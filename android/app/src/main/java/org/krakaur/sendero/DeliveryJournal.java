package org.krakaur.sendero;

import android.util.AtomicFile;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;

/** Crash-durable, private records awaiting classroom delivery. No network or classroom credentials. */
final class DeliveryJournal {
    private static final int MAX_RECORD_BYTES = 4 * 1024 * 1024;
    private static final String[] KINDS = {"projects", "multiplayer", "retos", "roundReview", "sessions", "usage", "rounds"};
    private final File root;

    DeliveryJournal(File noBackup) { root = new File(noBackup, "classroom-deliveries-v1"); }
    private static boolean validId(String id) { return id != null && id.matches("[a-zA-Z0-9-]{1,80}"); }
    private static boolean validKind(String value) {
        for (String kind : KINDS) if (kind.equals(value)) return true;
        return false;
    }
    private File directory(String profile, String kind) { return new File(new File(root, profile), kind); }
    private AtomicFile file(String profile, String kind, String id) {
        if (!validId(profile) || !validKind(kind) || !validId(id)) throw new IllegalArgumentException();
        return new AtomicFile(new File(directory(profile, kind), id + ".json"));
    }
    private static boolean containsCredential(Object value) {
        if (value instanceof JSONObject) {
            JSONObject object = (JSONObject) value;
            Iterator<String> keys = object.keys();
            while (keys.hasNext()) {
                String key = keys.next();
                if (key.matches("(?i)(token|password|secret|authorization|credentials|invitation)")) return true;
                if (containsCredential(object.opt(key))) return true;
            }
        } else if (value instanceof JSONArray) {
            JSONArray array = (JSONArray)value;
            for (int i=0; i<array.length(); i++) if (containsCredential(array.opt(i))) return true;
        }
        return false;
    }
    private static boolean sameJson(Object a, Object b) {
        if (a instanceof JSONObject && b instanceof JSONObject) {
            JSONObject x=(JSONObject)a, y=(JSONObject)b;
            if (x.length()!=y.length()) return false;
            Iterator<String> keys=x.keys();
            while (keys.hasNext()) { String k=keys.next(); if (!y.has(k) || !sameJson(x.opt(k),y.opt(k))) return false; }
            return true;
        }
        if (a instanceof JSONArray && b instanceof JSONArray) {
            JSONArray x=(JSONArray)a, y=(JSONArray)b;
            if (x.length()!=y.length()) return false;
            for (int i=0;i<x.length();i++) if (!sameJson(x.opt(i),y.opt(i))) return false;
            return true;
        }
        return a==null ? b==null : a.equals(b);
    }
    synchronized boolean write(String profile, String kind, String id, String payload) {
        AtomicFile destination = null;
        FileOutputStream output = null;
        try {
            destination = file(profile,kind,id);
            if (payload == null || payload.length() > MAX_RECORD_BYTES) return false;
            byte[] bytes = payload.getBytes(StandardCharsets.UTF_8);
            if (bytes.length > MAX_RECORD_BYTES) return false;
            JSONObject envelope = new JSONObject(payload), record = envelope.getJSONObject("record");
            if (!id.equals(record.optString("id")) || containsCredential(envelope)) return false;
            if (!profile.equals(envelope.optString("profile"))) return false;
            if (!record.isNull("profile") && !profile.equals(record.optString("profile"))) return false;
            File primary=destination.getBaseFile();
            if (primary.exists() || new File(primary.getPath()+".bak").exists()) {
                String previous = read(profile,kind,id);
                if (previous==null) return false;
                if (previous.equals(payload)) return true;
                JSONObject prior = new JSONObject(previous);
                if (!sameJson(prior.opt("classId"),envelope.opt("classId"))
                    || !sameJson(prior.opt("endpoint"),envelope.opt("endpoint"))
                    || !sameJson(prior.opt("record"),record)) return false;
                if (prior.has("pairedUsage")) {
                    if (envelope.has("pairedUsage") && !sameJson(prior.opt("pairedUsage"),envelope.opt("pairedUsage"))) return false;
                    envelope.put("pairedUsage",prior.get("pairedUsage"));
                }
                if (prior.has("cardBinding")) {
                    if (envelope.has("cardBinding") && !sameJson(prior.opt("cardBinding"),envelope.opt("cardBinding"))) return false;
                    envelope.put("cardBinding",prior.get("cardBinding"));
                }
                // Two active WebViews can commit server receipts out of order.
                if (prior.has("receivedAt") && (!envelope.has("receivedAt")
                    || prior.optLong("receivedAtMs",Long.MIN_VALUE)>envelope.optLong("receivedAtMs",Long.MIN_VALUE))) {
                    envelope.put("receivedAt",prior.get("receivedAt"));
                    if (prior.has("receivedAtMs")) envelope.put("receivedAtMs",prior.get("receivedAtMs"));
                }
                bytes = envelope.toString().getBytes(StandardCharsets.UTF_8);
                if (bytes.length > MAX_RECORD_BYTES) return false;
            }
            File parent = directory(profile,kind);
            if (!parent.isDirectory() && !parent.mkdirs()) return false;
            output = destination.startWrite();
            output.write(bytes);
            output.getFD().sync();
            destination.finishWrite(output);
            return true;
        } catch (Exception ignored) {
            if (output != null && destination != null) destination.failWrite(output);
            return false;
        }
    }
    synchronized String list(String profile) {
        if (!validId(profile)) return null;
        try {
            JSONArray result = new JSONArray();
            for (String kind : KINDS) {
                File dir = directory(profile,kind);
                if (!dir.exists()) continue;
                String[] names = dir.list();
                if (names == null) return null;
                Set<String> ids = new HashSet<>();
                for (String name : names) {
                    if (name.endsWith(".json.bak")) name = name.substring(0,name.length()-4);
                    if (!name.endsWith(".json")) continue;
                    String id = name.substring(0,name.length()-5);
                    if (validId(id) && ids.add(id)) result.put(new JSONObject().put("kind",kind).put("id",id));
                }
            }
            return result.toString();
        } catch (Exception ignored) { return null; }
    }
    synchronized String read(String profile, String kind, String id) {
        try (FileInputStream stream = file(profile,kind,id).openRead();
             ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
            byte[] part = new byte[8192];
            for (int n; (n = stream.read(part)) != -1;) {
                if (buffer.size() + n > MAX_RECORD_BYTES) throw new IOException("limit");
                buffer.write(part,0,n);
            }
            return buffer.toString("UTF-8");
        } catch (Exception ignored) { return null; }
    }
    synchronized boolean remove(String profile, String kind, String id) {
        try {
            AtomicFile entry = file(profile,kind,id);
            entry.delete();
            File primary = entry.getBaseFile();
            return !primary.exists() && !new File(primary.getPath()+".bak").exists();
        } catch (Exception ignored) { return false; }
    }
}
