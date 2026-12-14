"""Small sequential local fixtures: no product server, network or Cloudflare calls."""
import argparse
from datetime import datetime, timedelta, timezone
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location("improvement_harness", Path(__file__).resolve().parents[1] / "tools" / "improvement_harness.py")
H = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(H)


class HarnessTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="sendero-harness-")
        self.addCleanup(self.temp.cleanup)
        self.repo = Path(self.temp.name)
        self.ws = self.repo / "qa-private" / "loop"
        self.h = H.Harness(self.ws)
        self.h.init(self.repo, ["docs/contracts", "prototypes/c1-teacher"])
        self.target = self.repo / "docs/contracts/task.json"
        self.target.parent.mkdir(parents=True)
        self.target.write_bytes(b'{"version":1}\n')
        self.candidate = self.ws / "staged/task.json"
        self.candidate.parent.mkdir()
        self.candidate.write_bytes(b'{"version":2}\n')
        self.resources = {"observed_at":H.now(), "disk_pressure":"normal", "memory_pressure":"normal", "allow_local_small_job":True, "reason":"Tiny isolated unit fixtures", "public_requests_planned":0}
        H.write(self.ws / "resources.json", self.resources)
        H.write(self.ws / "evidence.json", {"fixture_assertion":"Versions remain explicit"})

    def test_runtime_profile_requires_explicit_authorization_and_exact_files(self):
        other = H.Harness(self.repo / "qa-private/runtime")
        with self.assertRaises(ValueError):
            other.init(self.repo, ["web/app.js"], profile="runtime-local")
        other.init(self.repo, ["web/app.js", "cloudflare/worker.mjs"], profile="runtime-local", authorization="User authorized C2 local runtime integration")
        self.assertEqual(other.target("web/app.js"), self.repo / "web/app.js")
        for target in ["web/other.js", "web/app.js/child.js", "cloudflare/wrangler.jsonc", "tools/improvement_harness.py", "AGENTS.md"]:
            with self.assertRaises(ValueError): other.target(target)

    def test_runtime_scope_cannot_authorize_directories_or_infrastructure(self):
        for i, scope in enumerate(["web", "docs/contracts", ".github/workflows/release.yml", "cloudflare/migrations/test.json", "web/package.json", "server/private.sqlite"]):
            other = H.Harness(self.repo / f"qa-private/rejected-{i}")
            with self.assertRaises(ValueError):
                other.init(self.repo, [scope], profile="runtime-local", authorization="C2")
        for scope in ["web/app.js", "server/receiver.mjs"]:
            other = H.Harness(self.repo / "qa-private/default-rejected")
            with self.assertRaises(ValueError): other.init(self.repo, [scope])

    def proposal(self):
        return {"objective":"Contract fixture", "implementer":"implementer", "findings":[{"id":"F1","disposition":"implement","reason":"Version needed"}],
            "changes":[{"target":"docs/contracts/task.json", "candidate":"staged/task.json", "before_sha256":H.sha(self.target), "candidate_sha256":H.sha(self.candidate), "finding_ids":["F1"]}],
            "artifacts":[{"path":"docs/contracts/task.json", "sha256":H.sha(self.candidate)}],
            "metrics":[{"id":"M1", "operator":"eq", "threshold":1, "denominator":1, "kind":"synthetic_test", "meaning":"One fixture invariant"}]}

    def apply(self, proposal=None):
        self.h.plan(proposal or self.proposal())
        return self.h.apply("resources.json")

    def evidence(self):
        return [{"path":"evidence.json", "sha256":H.sha(self.ws / "evidence.json")}]

    def verify(self, value=1):
        return self.h.verify({"actor":"validator", "revision_sha256":self.h.packet()["revision_sha256"], "public_requests_executed":0,
            "quota":{"before":{"status":"unavailable","reason":"Local fixtures; dashboard inaccessible"},"after":{"status":"unavailable","reason":"No public calls; unknown global usage"}},
            "results":[{"id":"M1", "value":value, "denominator":1, "kind":"synthetic_test", "evidence":self.evidence()}]})

    def receipt(self, actor, **overrides):
        packet = self.h.packet()
        return {"actor":actor, "revision_sha256":packet["revision_sha256"], "verification_sha256":packet["review_contract"]["verification_sha256"],
            "verdict":"accept", "limitations":"Fixture test; no human usability claim", "findings":[], "disagreements":[], "evidence":self.evidence(), **overrides}

    def reviews(self):
        self.h.review("teacher", self.receipt("teacher", disagreements=[{"id":"D1","position":"Prefer a smaller table"}]))
        self.h.review("critic", self.receipt("critic"))

    def test_real_apply_backup_verify_review_close_preserves_dissent(self):
        before = self.target.read_bytes()
        self.apply()
        directory, _, _ = self.h.current()
        self.assertEqual((directory / "backups/0000.bin").read_bytes(), before)
        self.assertEqual(self.target.read_bytes(), self.candidate.read_bytes())
        self.assertTrue(self.verify()["verified"])
        self.reviews()
        closed = self.h.close()
        self.assertEqual(closed["disagreements"][0]["id"], "D1")
        self.assertFalse(closed["next_cycle_started"])
        self.assertFalse(closed["publication_performed"])

    def test_new_file_and_reentry_are_idempotent(self):
        self.target.unlink()
        self.apply()
        directory, _, _ = self.h.current()
        before = H.sha(directory / "revision.json")
        self.h.apply("resources.json")
        self.assertEqual(H.sha(directory / "revision.json"), before)
        self.assertFalse((directory / "backups/0000.bin").exists())

    def test_escape_and_self_modification_are_forbidden(self):
        for value in ("../outside", "/outside", "C:/outside", "docs/contracts/../outside", "docs/contracts/x:stream", "web/index.html", "docs/contracts/AGENTS.md", "docs/contracts/AGENTS.md ", "docs/contracts/.ENV", "docs/contracts/.GIT/config", "docs/contracts/NUL.txt"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                self.h.target(value)
        h = H.Harness(self.repo / "other-loop")
        h.init(self.repo, ["tools", "tests", "docs"])
        for value in ("tools/improvement_harness.py", "tests/test_improvement_harness.py", "docs/HARNESS-MEJORA.md"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                h.target(value)
        for scope in ("Web", "CLOUDFLARE", ".Git", ".GITHUB"):
            with self.subTest(scope=scope), self.assertRaises(ValueError):
                H.Harness(self.repo / ("case-"+scope)).init(self.repo, [scope])

    def test_symlink_and_hardlink_are_rejected(self):
        link = self.repo / "docs/contracts/link.json"
        try:
            link.symlink_to(self.target)
        except (OSError, NotImplementedError):
            pass  # Windows may lack symlink privilege; hard-link branch still executes.
        else:
            with self.assertRaises(ValueError): self.h.target("docs/contracts/link.json")
            link.unlink()
        try:
            link.hardlink_to(self.target)
        except (OSError, NotImplementedError):
            self.skipTest("Filesystem does not support hard links")
        with self.assertRaises(ValueError): self.h.target("docs/contracts/link.json")

    def test_wrong_precondition_or_candidate_hash_blocks_plan(self):
        for field in ("before_sha256", "candidate_sha256"):
            proposal = self.proposal()
            proposal["changes"][0][field] = "0" * 64
            with self.subTest(field=field), self.assertRaises(ValueError): self.h.plan(proposal)
        self.assertEqual(self.target.read_bytes(), b'{"version":1}\n')

    def test_drift_after_plan_does_not_overwrite(self):
        self.h.plan(self.proposal())
        self.target.write_bytes(b"concurrent owner change")
        with self.assertRaises(ValueError): self.h.apply("resources.json")
        self.assertEqual(self.target.read_bytes(), b"concurrent owner change")

    def test_candidate_drift_does_not_write(self):
        self.h.plan(self.proposal())
        self.candidate.write_bytes(b"wrong bytes")
        with self.assertRaises(ValueError): self.h.apply("resources.json")
        self.assertEqual(self.target.read_bytes(), b'{"version":1}\n')

    def test_readonly_artifact_drift_blocks_all_writes(self):
        extra = self.repo / "docs/contracts/read-only.txt"
        extra.write_text("original", encoding="utf8")
        plan = self.proposal()
        plan["artifacts"].append({"path":"docs/contracts/read-only.txt", "sha256":H.sha(extra)})
        self.h.plan(plan)
        extra.write_text("changed", encoding="utf8")
        with self.assertRaises(ValueError): self.h.apply("resources.json")
        self.assertEqual(self.target.read_bytes(), b'{"version":1}\n')

    def test_crash_after_replace_recovers_without_losing_backup(self):
        self.h.plan(self.proposal())
        real_write = H.atomic_bytes
        def interrupted(path, data):
            real_write(path, data)
            if Path(path) == self.target: raise OSError("Simulated interruption after replacement")
        with patch.object(H, "atomic_bytes", interrupted), self.assertRaises(OSError): self.h.apply("resources.json")
        directory, _, _ = self.h.current()
        self.assertEqual(H.read(directory / "journal.json")["entries"]["docs/contracts/task.json"]["state"], "prepared")
        self.h.apply("resources.json")
        self.assertEqual((directory / "backups/0000.bin").read_bytes(), b'{"version":1}\n')
        self.assertEqual(H.read(directory / "journal.json")["state"], "applied")

    def test_byte_and_count_budgets(self):
        for budget in ({"max_file_bytes":5}, {"max_total_bytes":5}, {"max_files":1}):
            path = self.repo / ("small-" + next(iter(budget)))
            h = H.Harness(path)
            h.init(self.repo, ["docs/contracts"], budget)
            (path / "staged").mkdir()
            (path / "staged/task.json").write_bytes(self.candidate.read_bytes())
            with self.subTest(budget=budget), self.assertRaises(ValueError): h.plan(self.proposal())

    def test_resource_pressure_unknown_and_stale_block_apply(self):
        self.h.plan(self.proposal())
        for updates in ({"disk_pressure":"pressure"}, {"memory_pressure":"unknown"}, {"observed_at":(datetime.now(timezone.utc)-timedelta(hours=1)).isoformat()}, {"observed_at":"2026-10-21T10:00:00"}):
            H.write(self.ws / "resources.json", {**self.resources, **updates})
            with self.subTest(updates=updates), self.assertRaises(ValueError): self.h.apply("resources.json")
        self.assertEqual(self.target.read_bytes(), b'{"version":1}\n')

    def test_hard_io_counter_blocks_reads_and_writes_before_access(self):
        H.IO = H.LogicalIO(2)
        try:
            with self.assertRaises(ValueError): H.file_bytes(self.target)
            with self.assertRaises(ValueError): H.sha(self.target)
            with self.assertRaises(ValueError): H.atomic_bytes(self.target, b"123")
            self.assertEqual(H.IO.snapshot()["total_bytes"], 0)
        finally:
            H.IO = None
        self.assertEqual(self.target.read_bytes(), b'{"version":1}\n')

    def test_io_reservation_prevents_partial_apply(self):
        path = self.repo / "io-loop"
        h = H.Harness(path)
        h.init(self.repo, ["docs/contracts"], {"max_io_bytes":40000})
        (path / "staged").mkdir()
        (path / "staged/task.json").write_bytes(self.candidate.read_bytes())
        H.write(path / "resources.json", self.resources)
        h.plan(self.proposal())
        with self.assertRaises(ValueError): h.apply("resources.json")
        self.assertEqual(self.target.read_bytes(), b'{"version":1}\n')
        self.assertFalse((h.current()[0] / "journal.json").exists())

    def test_time_budget_pauses_between_operations_then_resumes(self):
        self.h.plan(self.proposal())
        with patch.object(H.time, "monotonic", side_effect=[0, 9]), self.assertRaises(ValueError): self.h.apply("resources.json")
        directory, _, _ = self.h.current()
        self.assertEqual(H.read(directory / "journal.json")["state"], "paused_time_budget")
        self.assertEqual(self.target.read_bytes(), b'{"version":1}\n')
        self.h.apply("resources.json")

    def test_metrics_failure_and_actor_nonindependence_block_close(self):
        self.apply()
        self.assertFalse(self.verify(0)["verified"])
        with self.assertRaises(ValueError): self.h.review("teacher", self.receipt("implementer"))
        self.h.review("teacher", self.receipt("teacher"))
        with self.assertRaises(ValueError): self.h.review("critic", self.receipt("teacher"))
        self.h.review("critic", self.receipt("critic"))
        with self.assertRaises(ValueError): self.h.close()

    def test_open_blocker_and_changed_verification_cannot_close(self):
        self.apply(); self.verify()
        self.h.review("teacher", self.receipt("teacher"))
        self.h.review("critic", self.receipt("critic", findings=[{"id":"BLOCK", "status":"open", "severity":"blocker"}]))
        with self.assertRaises(ValueError): self.h.close()
        self.h.review("critic", self.receipt("critic"))
        self.verify()  # new receipt timestamp changes the review-bound hash
        with self.assertRaises(ValueError): self.h.close()

    def test_changed_evidence_or_artifact_invalidates_close(self):
        self.apply(); self.verify(); self.reviews()
        (self.ws / "evidence.json").write_bytes(b"tampered")
        with self.assertRaises(ValueError): self.h.close()
        self.target.write_bytes(b"tampered")
        with self.assertRaises(ValueError): self.h.packet()

    def test_open_findings_must_carry_forward(self):
        self.apply(); self.verify()
        self.h.review("critic", self.receipt("critic", verdict="revise", findings=[{"id":"BLOCK", "status":"open", "severity":"blocker"}]))
        proposal = self.proposal()
        with self.assertRaises(ValueError): self.h.plan(proposal)
        proposal["findings"].append({"id":"BLOCK", "disposition":"defer", "reason":"Explicitly deferred to isolated next prototype iteration"})
        self.h.plan(proposal)
        self.assertEqual(self.h.current()[0].name, "0002")

    def test_changed_config_and_concurrent_writer_rejected(self):
        with self.h.lock():
            with self.assertRaises(ValueError):
                with self.h.lock(): pass
        self.assertFalse((self.ws / ".writer.lock").exists())
        config = H.read(self.ws / "config.json")
        config["allowed_scopes"].append("web")
        H.write(self.ws / "config.json", config)
        with self.assertRaises(ValueError): self.h.config()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--report")
    args = parser.parse_args()
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(HarnessTests)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    if args.report:
        H.write(args.report, {"at":H.now(), "tests":result.testsRun, "failures":len(result.failures), "errors":len(result.errors), "skipped":len(result.skipped), "success":result.wasSuccessful(),
            "scope":"Temporary small filesystem fixtures only", "public_requests_executed":0,
            "quota":{"before":"unavailable; record operator observation separately", "after":"unavailable; no inference about global quota"}})
    raise SystemExit(0 if result.wasSuccessful() else 1)
