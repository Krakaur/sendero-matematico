#!/usr/bin/env python3
"""Bounded local improvement loop. No network, shell, model calls or publication."""
from __future__ import annotations
import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import wraps
import hashlib
import json
import math
import ntpath
import os
from pathlib import Path
import re
import time
import uuid

SCHEMA = "sendero.improvement.v1"
DEFAULT_BUDGET = {"max_files": 24, "max_file_bytes": 524288,
                  "max_total_bytes": 2097152, "max_apply_seconds": 8,
                  "max_io_bytes": 16777216}
ROLES = ("teacher", "critic")
MAX_JSON_BYTES = 262144
MAX_OUTPUT_BYTES = 65536
IO = None
LAST_IO = None

class LogicalIO:
    def __init__(self, limit):
        self.limit, self.read_bytes, self.written_bytes = limit, 0, 0

    def ensure(self, amount):
        require(self.read_bytes + self.written_bytes + amount <= self.limit, "Logical I/O budget exhausted; no success is recorded")

    def charge(self, amount, writing=False):
        self.ensure(amount)
        if writing: self.written_bytes += amount
        else: self.read_bytes += amount

    def snapshot(self):
        return {"read_bytes":self.read_bytes, "written_bytes":self.written_bytes,
                "total_bytes":self.read_bytes+self.written_bytes, "limit_bytes":self.limit,
                "meaning":"Logical file bytes; not physical HDD I/O or other applications"}

def measured(method):
    @wraps(method)
    def call(self, *args, **kwargs):
        global IO, LAST_IO
        if IO is not None: return method(self, *args, **kwargs)
        IO = LogicalIO(DEFAULT_BUDGET["max_io_bytes"])
        try:
            if method.__name__ != "init":
                IO.limit = self.config()["budget"]["max_io_bytes"]
                IO.ensure(0)
            result = method(self, *args, **kwargs)
            if isinstance(result, dict): result = {**result, "logical_io":IO.snapshot()}
            return result
        finally:
            LAST_IO = IO.snapshot()
            IO = None
    return call

def now():
    return datetime.now(timezone.utc).isoformat()

def require(condition, message):
    if not condition:
        raise ValueError(message)

def read(path):
    require(Path(path).stat().st_size <= MAX_JSON_BYTES, "JSON input exceeds metadata byte ceiling")
    return json.loads(file_bytes(path, MAX_JSON_BYTES).decode("utf-8-sig"))

def file_bytes(path, ceiling=2097152):
    size = Path(path).stat().st_size
    require(size <= ceiling, "Bounded file read exceeds byte ceiling")
    if IO: IO.charge(size)
    with Path(path).open("rb") as stream:
        data = stream.read(size)
    require(Path(path).stat().st_size == size and len(data) == size, "File changed during bounded read")
    return data

def sha(path):
    if not Path(path).is_file():
        return None
    size = Path(path).stat().st_size
    require(size <= 2097152, "Hash source exceeds small-file ceiling")
    if IO: IO.charge(size)
    digest = hashlib.sha256()
    with Path(path).open("rb") as stream:
        remaining = size
        while remaining:
            block = stream.read(min(65536, remaining))
            require(block, "Hash source shrank")
            digest.update(block)
            remaining -= len(block)
    require(Path(path).stat().st_size == size, "Hash source changed size")
    return digest.hexdigest()

def atomic_bytes(path, data):
    if IO: IO.charge(len(data), writing=True)
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_name(".harness-" + uuid.uuid4().hex + ".tmp")
    try:
        with temp.open("xb") as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp, path)
    finally:
        if temp.exists():
            temp.unlink()

def write(path, value):
    data = (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode()
    require(len(data) <= MAX_JSON_BYTES, "JSON output exceeds recoverable metadata byte ceiling")
    atomic_bytes(path, data)

def relative(value):
    require(isinstance(value, str) and value.strip(), "A relative path is required")
    value = value.replace("\\", "/")
    require(not ntpath.splitdrive(value)[0] and not value.startswith("/"), "Absolute paths are forbidden")
    parts = value.split("/")
    require(all(p not in ("", ".", "..") for p in parts), "Empty or traversing path segment")
    require(not any(":" in p for p in parts), "Alternate streams are forbidden")
    require(not any(p.endswith((" ", ".")) for p in parts), "Ambiguous Windows trailing characters are forbidden")
    require(not any(re.fullmatch(r"(?i)(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?", p) for p in parts), "Windows device paths are forbidden")
    return Path(*parts)

def canonical_root(value):
    absolute = Path(value).absolute()
    for path in [absolute, *absolute.parents]:
        require(not path.is_symlink(), "Root cannot traverse a symbolic link")
        if hasattr(path, "is_junction"):
            require(not path.is_junction(), "Root cannot traverse a junction")
    return absolute.resolve()

def safe(base, value, must_exist=False):
    """Check every explicit path component, including Windows junctions."""
    base = Path(base).resolve()
    rel = relative(value)
    cursor = base
    for part in rel.parts:
        cursor = cursor / part
        require(not cursor.is_symlink(), "Symbolic links are forbidden: " + str(cursor))
        if hasattr(cursor, "is_junction"):
            require(not cursor.is_junction(), "Junctions are forbidden: " + str(cursor))
    path = cursor.resolve()
    require(path.is_relative_to(base), "Path leaves its declared root")
    if path.is_file():
        require(path.stat().st_nlink == 1, "Hard-linked files are forbidden")
    if must_exist:
        require(path.is_file(), "Required file is absent: " + str(path))
    return path

def sized(paths, budget):
    require(len(paths) <= budget["max_files"], "File-count budget exceeded")
    total = 0
    for path in paths:
        size = path.stat().st_size if path.is_file() else 0
        require(size <= budget["max_file_bytes"], "Per-file byte budget exceeded: " + str(path))
        total += size
    require(total <= budget["max_total_bytes"], "Total byte budget exceeded")
    return total

class Harness:
    def __init__(self, workspace):
        self.ws = canonical_root(workspace)

    @contextmanager
    def lock(self):
        self.ws.mkdir(parents=True, exist_ok=True)
        path = self.ws / ".writer.lock"
        lock_data = json.dumps({"pid": os.getpid(), "at": now()}).encode()
        if IO: IO.charge(len(lock_data), writing=True)
        try:
            descriptor = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        except FileExistsError:
            raise ValueError("Another writer or stale lock exists; inspect its PID before removing the lock")
        try:
            os.write(descriptor, lock_data)
            os.close(descriptor)
            yield
        finally:
            path.unlink(missing_ok=True)

    @measured
    def init(self, repo, scopes, budget=None, profile="c1", authorization=None):
        require(not (self.ws / "config.json").exists(), "Workspace configuration is immutable")
        repo = canonical_root(repo)
        require(repo.is_dir(), "Repository directory is absent")
        normalized = [relative(s).as_posix() for s in scopes]
        require(normalized, "At least one authorized scope is required")
        require(profile in {"c1", "runtime-local"}, "Unknown operation profile")
        if profile == "runtime-local":
            require(isinstance(authorization, str) and authorization.strip(), "Record the explicit runtime-cycle authorization")
        for scope in normalized:
            rel = relative(scope)
            first = rel.parts[0].casefold()
            if profile == "c1":
                require(first not in {"web", "cloudflare", "server", ".git", ".github"}, "C1 cannot modify runtime, cloud, Git metadata or workflows")
            else:
                require(first in {"web", "cloudflare", "server", "tests", "docs"} and len(rel.parts) >= 2,
                        "Runtime profile only accepts explicit project file paths")
                require(rel.suffix.lower() in {".js", ".mjs", ".html", ".css", ".md", ".json"}, "Runtime file type outside the allowed local-edit profile")
                require(not safe(repo, scope).is_dir(), "Runtime profile cannot authorize whole directories")
                require(first != "cloudflare" or rel.as_posix().casefold() == "cloudflare/worker.mjs", "Cloud configuration and migrations are outside this profile")
                require(rel.name.casefold() not in {"package.json", "package-lock.json"}, "Dependency changes need separate handling")
            safe(repo, scope)
        limits = {**DEFAULT_BUDGET, **(budget or {})}
        require(set(limits) == set(DEFAULT_BUDGET), "Unknown budget field")
        require(all(isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and v > 0 for v in limits.values()), "Positive finite budgets required")
        require(limits["max_files"] <= 100 and limits["max_file_bytes"] <= 2097152 and limits["max_total_bytes"] <= 8388608 and limits["max_apply_seconds"] <= 60 and limits["max_io_bytes"] <= 67108864, "Budget exceeds small-job ceiling")
        if IO:
            IO.limit = limits["max_io_bytes"]
            IO.ensure(0)
        config = {"schema": SCHEMA, "repo": str(repo), "allowed_scopes": normalized, "budget": limits,
                  "profile": profile, "authorization": authorization,
                  "created_at": now(), "capability": "local bounded file replacement only; no scheduling or publication"}
        write(self.ws / "config.json", config)
        write(self.ws / "config-binding.json", {"sha256": sha(self.ws / "config.json")})
        return config

    def config(self):
        path = self.ws / "config.json"
        require(sha(path) == read(self.ws / "config-binding.json")["sha256"], "Configuration changed")
        config = read(path)
        require(config["schema"] == SCHEMA, "Unsupported configuration")
        return config

    def target(self, name):
        config = self.config()
        rel = relative(name)
        normalized = rel.as_posix().lower()
        require(rel.name.lower() != "agents.md" and normalized not in {
            "tools/improvement_harness.py", "tests/test_improvement_harness.py",
            "docs/harness-mejora.md"}, "The loop cannot replace its own implementation, verifier or operating rules")
        exact = config.get("profile", "c1") == "runtime-local"
        require(any(rel == relative(scope) or (not exact and rel.is_relative_to(relative(scope))) for scope in config["allowed_scopes"]), "Target is outside the authorized scope: " + name)
        require(not any(part.casefold() == ".git" or part.casefold().startswith(".env") or re.search(r"(?i)^(credentials?|secrets?|tokens?|invitations?)(\.|$)", part) for part in rel.parts), "Credential/security file targets are forbidden")
        path = safe(config["repo"], name)
        require(not path.is_relative_to(self.ws), "The loop cannot replace its own state")
        return path

    def current(self):
        ref = read(self.ws / "current.json")
        directory = safe(self.ws, ref["directory"])
        path = directory / "plan.json"
        require(sha(path) == ref["plan_sha256"], "Current plan changed")
        return directory, read(path), ref["plan_sha256"]

    @measured
    def plan(self, proposal):
        config = self.config()
        require(proposal.get("implementer", "").strip(), "Name the implementer")
        require(proposal.get("objective", "").strip(), "Define the prompt objective")
        findings = proposal.get("findings", [])
        ids = [f["id"] for f in findings]
        require(ids and len(ids) == len(set(ids)), "Findings need unique ids")
        for finding in findings:
            require(finding.get("disposition") in {"implement", "defer"}, "Each finding needs a disposition")
            require(finding.get("reason", "").strip(), "Each finding needs a rationale")
        changes = proposal.get("changes", [])
        targets = [x["target"] for x in changes]
        require(len({self.target(t) for t in targets}) == len(targets), "Duplicate change targets")
        covered = set()
        paths = []
        for change in changes:
            target = self.target(change["target"])
            require(not target.exists() or target.is_file(), "Targets must be regular files")
            candidate = safe(self.ws, change["candidate"], True)
            paths.extend([target, candidate])
            require(set(change.get("finding_ids", [])).issubset(ids), "Unknown finding in change")
            covered.update(change["finding_ids"])
        sized(paths, config["budget"])
        for change in changes:
            require(sha(self.target(change["target"])) == change.get("before_sha256"), "Target precondition does not match")
            require(sha(safe(self.ws, change["candidate"], True)) == change.get("candidate_sha256"), "Candidate hash does not match")
        require({f["id"] for f in findings if f["disposition"] == "implement"}.issubset(covered), "An implementable finding has no concrete change")
        require(not ({f["id"] for f in findings if f["disposition"] == "defer"} & covered), "Deferred findings cannot be claimed by a change")
        artifacts = proposal.get("artifacts", [])
        artifact_names = [a["path"] for a in artifacts]
        require(artifacts and len(set(artifact_names)) == len(artifact_names), "Declare unique reviewed artifacts")
        sized([self.target(a["path"]) for a in artifacts], config["budget"])
        expected = {x["target"]: x["candidate_sha256"] for x in changes}
        require(set(targets).issubset(artifact_names), "Every changed file must be reviewed")
        for artifact in artifacts:
            wanted = expected.get(artifact["path"], sha(self.target(artifact["path"])))
            require(wanted is not None and artifact.get("sha256") == wanted, "Artifact must name its expected post-apply hash")
        metrics = proposal.get("metrics", [])
        require(metrics and len({m["id"] for m in metrics}) == len(metrics), "Declare unique metrics before implementation")
        for metric in metrics:
            require(metric.get("operator") in {"eq", "ge", "le"}, "Metric operator must be eq/ge/le")
            require(metric.get("kind") in {"structural", "expert_task", "synthetic_test"}, "Unsupported evidence kind for C1")
            for field in ("threshold", "denominator"):
                value = metric.get(field)
                require(isinstance(value, (float, int)) and not isinstance(value, bool) and math.isfinite(value), "Finite numeric metric target and denominator required")
            require(metric["denominator"] > 0 and metric.get("meaning", "").strip(), "Define denominator meaning")
        prior = self.ws / "current.json"
        number = 1
        if prior.exists():
            directory, old, _ = self.current()
            number = int(directory.name) + 1
            require(not (directory / "journal.json").exists() or read(directory / "journal.json").get("state") == "applied", "Finish or inspect the previous partial apply before replanning")
            for role in ROLES:
                path = directory / (role + "-review.json")
                if path.exists():
                    open_ids = {f["id"] for f in read(path).get("findings", []) if f.get("status") == "open"}
                    require(open_ids.issubset(ids), "Carry forward open review findings; do not silently drop them")
        directory = self.ws / "iterations" / f"{number:04d}"
        require(not directory.exists(), "Iteration already exists")
        write(directory / "plan.json", proposal)
        write(self.ws / "current.json", {"directory": directory.relative_to(self.ws).as_posix(), "plan_sha256": sha(directory / "plan.json")})
        return {"iteration": number, "plan_sha256": sha(directory / "plan.json"), "next": "apply --resources <private observation.json>"}

    def resources(self, filename):
        path = safe(self.ws, filename, True)
        sized([path], self.config()["budget"])
        observation = read(path)
        require(observation.get("disk_pressure") in {"normal", "unknown", "pressure"}, "Explicit disk-pressure observation required")
        require(observation.get("memory_pressure") in {"normal", "unknown", "pressure"}, "Explicit memory-pressure observation required")
        require(observation["disk_pressure"] == observation["memory_pressure"] == "normal", "Resource pressure or unknown state: apply is blocked")
        require(observation.get("allow_local_small_job") is True and observation.get("reason", "").strip(), "Small-job decision and rationale required")
        observed = datetime.fromisoformat(observation["observed_at"].replace("Z", "+00:00"))
        require(observed.utcoffset() is not None, "Resource timestamp needs a timezone")
        age = (datetime.now(timezone.utc) - observed).total_seconds()
        require(-60 <= age <= 1800, "Resource observation must be recent (30 minutes)")
        require(observation.get("public_requests_planned") == 0, "Only local jobs are supported")
        return {"path": filename, "sha256": sha(path), "observation": observation}

    @measured
    def apply(self, resource_file):
        started = time.monotonic()
        config = self.config()
        directory, plan, plan_hash = self.current()
        resource = self.resources(resource_file)
        changes = plan["changes"]
        paths = [p for change in changes for p in (self.target(change["target"]), safe(self.ws, change["candidate"], True))]
        total = sized(paths, config["budget"])
        for change in changes:
            require(sha(safe(self.ws, change["candidate"], True)) == change["candidate_sha256"], "Staged candidate changed")
            require(sha(self.target(change["target"])) in (change["before_sha256"], change["candidate_sha256"]), "Target changed since planning; refusing overwrite")
        changed_paths = {self.target(change["target"]) for change in changes}
        artifacts = [(self.target(a["path"]), a["sha256"]) for a in plan["artifacts"]]
        sized([p for p, _ in artifacts], config["budget"])
        for artifact, expected in artifacts:
            if artifact not in changed_paths:
                require(sha(artifact) == expected, "Unchanged review artifact drifted before apply")
        path = directory / "journal.json"
        journal = read(path) if path.exists() else {"plan_sha256": plan_hash, "state": "applying", "entries": {}, "started_at": now()}
        require(journal["plan_sha256"] == plan_hash, "Journal belongs to another plan")
        journal["resources"] = resource
        # Reserve a conservative allowance for all remaining copies, hashes and
        # growing journal snapshots before the first mutation. Accounting also
        # enforces the hard byte ceiling on every individual read/write.
        projected = {**journal, "entries":dict(journal["entries"])}
        for index, change in enumerate(changes):
            projected["entries"][change["target"]] = {"state":"applied", "before_sha256":change["before_sha256"],
                "after_sha256":change["candidate_sha256"], "backup":f"iterations/{directory.name}/backups/{index:04d}.bin"}
        journal_allowance = len(json.dumps(projected, ensure_ascii=False, indent=2).encode()) + 4096
        require(journal_allowance <= MAX_JSON_BYTES, "Projected journal exceeds recoverable metadata ceiling")
        metadata = 2*(self.ws / "config.json").stat().st_size + (self.ws / "config-binding.json").stat().st_size
        artifact_bytes = sum(p.stat().st_size for p, _ in artifacts if p.is_file())
        forecast = (4*len(changes)+4*len(artifacts)+10)*metadata + 12*total + 4*artifact_bytes + (2*len(changes)+4)*journal_allowance + 3*len(json.dumps(plan).encode()) + 16384
        if IO: IO.ensure(forecast)
        journal["reserved_logical_io_upper_bound"] = forecast
        write(path, journal)
        for index, change in enumerate(changes):
            if time.monotonic() - started > config["budget"]["max_apply_seconds"]:
                journal["state"] = "paused_time_budget"
                write(path, journal)
                raise ValueError("Apply time budget exhausted between writes; resume this same plan")
            target = self.target(change["target"])
            candidate = safe(self.ws, change["candidate"], True)
            actual = sha(target)
            entry = journal["entries"].get(change["target"])
            if actual == change["candidate_sha256"]:
                journal["entries"][change["target"]] = {**(entry or {}), "state": "applied" if entry else "already_present", "after_sha256": actual}
                write(path, journal)
                continue
            require(actual == change["before_sha256"], "Concurrent target change")
            candidate_bytes = file_bytes(candidate, config["budget"]["max_file_bytes"])
            require(hashlib.sha256(candidate_bytes).hexdigest() == change["candidate_sha256"], "Concurrent candidate change")
            backup = directory / "backups" / f"{index:04d}.bin"
            if actual is not None:
                if backup.exists():
                    require(sha(backup) == actual, "Existing backup differs from original")
                else:
                    before_bytes = file_bytes(target, config["budget"]["max_file_bytes"])
                    require(hashlib.sha256(before_bytes).hexdigest() == actual, "Concurrent backup source change")
                    atomic_bytes(backup, before_bytes)
                require(sha(backup) == actual, "Backup verification failed before replacement")
            journal["entries"][change["target"]] = {"state": "prepared", "before_sha256": actual,
                "backup": backup.relative_to(self.ws).as_posix() if actual is not None else None}
            write(path, journal)
            require(sha(self.target(change["target"])) == actual, "Target changed immediately before replacement")
            atomic_bytes(target, candidate_bytes)
            require(sha(target) == change["candidate_sha256"], "Written bytes failed validation")
            journal["entries"][change["target"]].update({"state": "applied", "after_sha256": change["candidate_sha256"]})
            write(path, journal)
        journal.update({"state": "applied", "finished_at": now(), "elapsed_seconds": time.monotonic()-started, "preflight_bytes": total,
                        "time_limit_semantics": "Stop between operations; cannot preempt an OS-blocked disk write"})
        write(path, journal)
        manifest = self.revision(plan, plan_hash)
        manifest_path = directory / "revision.json"
        if manifest_path.exists():
            require(read(manifest_path) == manifest, "Revision changed after prior apply")
        else:
            write(manifest_path, manifest)
        return {"state": "applied", "revision_sha256": sha(manifest_path), "entries": journal["entries"], "next": "verify; review teacher; review critic; close"}

    def revision(self, plan, plan_hash):
        sized([self.target(a["path"]) for a in plan["artifacts"]], self.config()["budget"])
        for artifact in plan["artifacts"]:
            require(sha(self.target(artifact["path"])) == artifact["sha256"], "Reviewed artifact drift: " + artifact["path"])
        return {"plan_sha256": plan_hash, "artifacts": plan["artifacts"]}

    def binding(self):
        directory, plan, plan_hash = self.current()
        require((directory / "revision.json").is_file(), "Apply has not completed")
        require(read(directory / "journal.json")["state"] == "applied", "Apply is partial")
        require(read(directory / "revision.json") == self.revision(plan, plan_hash), "Revision manifest mismatch")
        return directory, plan, sha(directory / "revision.json")

    def evidence(self, entries):
        require(isinstance(entries, list) and entries, "Local evidence references required")
        paths = [safe(self.ws, e["path"], True) for e in entries]
        sized(paths, self.config()["budget"])
        for item, path in zip(entries, paths):
            require(item.get("sha256") == sha(path), "Evidence changed or hash absent")
        return entries

    @measured
    def verify(self, receipt):
        directory, plan, revision_hash = self.binding()
        require(receipt.get("revision_sha256") == revision_hash, "Verification belongs to a different revision")
        require(receipt.get("actor", "").strip(), "Name the validator")
        quota = receipt.get("quota", {})
        for phase in ("before", "after"):
            value = quota.get(phase, {})
            require(value.get("status") in {"verified", "unavailable"} and value.get("reason", "").strip(), "Record quota before/after; unavailable is not zero")
        require(receipt.get("public_requests_executed") == 0, "C1 verification must remain local")
        results = receipt.get("results", [])
        require(len(results) == len(plan["metrics"]) and {r["id"] for r in results} == {m["id"] for m in plan["metrics"]}, "Metrics do not cover the declared contract")
        index = {r["id"]: r for r in results}
        failures = []
        for metric in plan["metrics"]:
            result = index[metric["id"]]
            require(result.get("denominator") == metric["denominator"] and result.get("kind") == metric["kind"], "Metric denominator or evidence kind changed")
            value = result.get("value")
            require(isinstance(value, (int,float)) and not isinstance(value,bool) and math.isfinite(value), "Finite metric observation required")
            self.evidence(result.get("evidence", []))
            passed = {"eq": value == metric["threshold"], "ge": value >= metric["threshold"], "le": value <= metric["threshold"]}[metric["operator"]]
            if not passed: failures.append(metric["id"])
        stored = {**receipt, "metric_failures": failures, "received_at": now()}
        write(directory / "verification.json", stored)
        return {"verified": not failures, "failures": failures}

    @measured
    def review(self, role, receipt):
        require(role in ROLES, "Unknown review role")
        directory, plan, revision_hash = self.binding()
        require(receipt.get("revision_sha256") == revision_hash, "Review belongs to a different revision")
        verification = directory / "verification.json"
        require(verification.is_file() and receipt.get("verification_sha256") == sha(verification), "Review must bind the current metric verification")
        require(receipt.get("actor", "").strip() and receipt["actor"] != plan["implementer"], "Reviewer must be distinct from implementer")
        other = directory / (("critic" if role == "teacher" else "teacher") + "-review.json")
        if other.exists(): require(read(other)["actor"] != receipt["actor"], "Teacher and critic must be distinct actors")
        require(receipt.get("verdict") in {"accept", "revise"}, "Review verdict must be accept/revise")
        require(receipt.get("limitations", "").strip(), "Review limitations required")
        require(isinstance(receipt.get("disagreements"), list), "Preserve explicit disagreement list, including empty when none")
        for dissent in receipt["disagreements"]:
            require(isinstance(dissent, dict) and dissent.get("id") and dissent.get("position"), "Disagreements need an id and position")
        require(isinstance(receipt.get("findings"), list), "Explicit reviewed finding list required")
        for finding in receipt["findings"]:
            require(finding.get("id") and finding.get("status") in {"open", "resolved"} and finding.get("severity") in {"blocker", "nonblocking"}, "Malformed review finding")
        self.evidence(receipt.get("evidence", []))
        write(directory / (role + "-review.json"), {**receipt, "received_at": now()})
        return {"recorded": role, "verdict": receipt["verdict"]}

    @measured
    def close(self):
        directory, plan, revision_hash = self.binding()
        verification = read(directory / "verification.json")
        require(verification["revision_sha256"] == revision_hash and not verification["metric_failures"], "Verification failed or became stale")
        for result in verification["results"]: self.evidence(result["evidence"])
        actors = {plan["implementer"]}
        disagreements = []
        for role in ROLES:
            receipt = read(directory / (role + "-review.json"))
            require(receipt["actor"] not in actors, "Independent review actors required")
            actors.add(receipt["actor"])
            require(receipt["revision_sha256"] == revision_hash, "Stale review")
            require(receipt.get("verification_sha256") == sha(directory / "verification.json"), "Metric verification changed after review")
            require(receipt["verdict"] == "accept", "Critical or teacher review still requests changes")
            require(not any(f["status"] == "open" and f["severity"] == "blocker" for f in receipt["findings"]), "Open blocker cannot be overridden by accept")
            self.evidence(receipt["evidence"])
            disagreements.extend({"role":role, **d} for d in receipt["disagreements"])
        outcome = {"closed_at": now(), "objective": plan["objective"], "revision_sha256": revision_hash,
                   "state": "closed_with_explicit_limits", "findings": plan["findings"], "metrics": verification["results"],
                   "disagreements": disagreements, "next_cycle_started": False, "publication_performed": False,
                   "limits": "Checks declared contracts and bytes; does not establish truth, human usability, educational efficacy or authentic reviewer identities."}
        write(directory / "closeout.json", outcome)
        return outcome

    @measured
    def packet(self):
        directory, plan, revision_hash = self.binding()
        return {"objective":plan["objective"], "revision_sha256":revision_hash, "artifacts":plan["artifacts"],
                "metrics":plan["metrics"], "findings":plan["findings"], "review_contract":{"actor":"ACTUAL_ACTOR", "revision_sha256":revision_hash, "verification_sha256":sha(directory / "verification.json"), "verdict":"accept|revise", "limitations":"Required", "findings":[], "disagreements":[], "evidence":[{"path":"relative/to/workspace", "sha256":"actual"}]}}

def main():
    global IO, LAST_IO
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace", required=True)
    sub = parser.add_subparsers(dest="command", required=True)
    init = sub.add_parser("init"); init.add_argument("--repo", required=True); init.add_argument("--allow", action="append", required=True); init.add_argument("--budget"); init.add_argument("--profile", choices=["c1","runtime-local"], default="c1"); init.add_argument("--authorization")
    plan = sub.add_parser("plan"); plan.add_argument("file")
    apply = sub.add_parser("apply"); apply.add_argument("--resources", required=True)
    verify = sub.add_parser("verify"); verify.add_argument("file")
    review = sub.add_parser("review"); review.add_argument("role", choices=ROLES); review.add_argument("file")
    sub.add_parser("close"); sub.add_parser("packet")
    args = parser.parse_args(); harness = Harness(args.workspace)
    IO = LogicalIO(DEFAULT_BUDGET["max_io_bytes"])
    try:
        if args.command != "init":
            IO.limit = harness.config()["budget"]["max_io_bytes"]
            IO.ensure(0)
        with harness.lock():
            if args.command == "init": result = harness.init(args.repo, args.allow, read(args.budget) if args.budget else None, args.profile, args.authorization)
            elif args.command == "plan": result = harness.plan(read(args.file))
            elif args.command == "apply": result = harness.apply(args.resources)
            elif args.command == "verify": result = harness.verify(read(args.file))
            elif args.command == "review": result = harness.review(args.role, read(args.file))
            elif args.command == "packet": result = harness.packet()
            else: result = harness.close()
        result = {**result, "logical_io":IO.snapshot()}
    finally:
        LAST_IO = IO.snapshot()
        IO = None
    output = json.dumps(result, ensure_ascii=False, indent=2)
    if len(output.encode("utf-8")) > MAX_OUTPUT_BYTES:
        output = json.dumps({"output_truncated":True, "workspace":str(harness.ws),
                             "message":"Full result retained in the bounded local iteration artifacts"})
    print(output)
    return 0 if args.command != "verify" or result["verified"] else 1

if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (ValueError, KeyError, OSError, json.JSONDecodeError) as error:
        print(json.dumps({"error":str(error), "logical_io":LAST_IO},ensure_ascii=False))
        raise SystemExit(2)
