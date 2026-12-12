package org.krakaur.sendero;

import android.net.Uri;
import android.webkit.WebResourceRequest;

import java.util.Map;

/** Only the bundled game may request the fixed classroom service. */
final class ClassroomNetwork {
    private ClassroomNetwork() {}

    private static String header(Map<String, String> headers, String key) {
        for (Map.Entry<String, String> entry : headers.entrySet())
            if (key.equalsIgnoreCase(entry.getKey())) return entry.getValue();
        return "";
    }

    static boolean allows(WebResourceRequest request, boolean fixture) {
        if (request.isForMainFrame()) return false;
        Uri uri = request.getUrl();
        if (uri.getEncodedUserInfo() != null || uri.getEncodedFragment() != null) return false;
        boolean endpoint = fixture
            ? "http".equals(uri.getScheme()) && "127.0.0.1".equals(uri.getHost()) && uri.getPort() == 4180
            : "https".equals(uri.getScheme()) && "sendero-aula.dirkhans.workers.dev".equals(uri.getHost()) && uri.getPort() == -1;
        if (!endpoint) return false;
        String path = uri.getEncodedPath();
        if (path == null) return false;
        Map<String,String> headers = request.getRequestHeaders();
        String origin = header(headers, "Origin");
        if (!origin.isEmpty() && !"https://appassets.androidplatform.net".equals(origin)) return false;
        String method = request.getMethod();
        boolean preflight = "OPTIONS".equals(method);
        if (preflight) method = header(headers, "Access-Control-Request-Method");
        if (!"GET".equals(method) && !"POST".equals(method)) return false;
        String query = uri.getEncodedQuery();
        if (query != null && !("GET".equals(method) && query.matches("after=[0-9]{1,16}")
            && path.matches("/(use|reports|projects|rounds|multiplayer)"))) return false;
        // A child presents a code or a group link to join. No data are transmitted on ordinary startup.
        if ("GET".equals(method) && path.matches("/groups/[2-9a-km-zA-HJ-NP-Z]{10}")) return true;
        if ("POST".equals(method) && (path.equals("/join") || path.equals("/groups")
            || path.matches("/groups/[2-9a-km-zA-HJ-NP-Z]{10}/claim"))) return true;
        if (!preflight && !header(headers, "Authorization").startsWith("Bearer ")) return false;
        if ("GET".equals(method))
            return path.matches("/(capabilities|tasks|students|reports|projects|rounds|use|multiplayer)");
        return path.matches("/(enrollment|reto|tasks|students|students/(seats|revoke|release|codes)|reports|projects|rounds|use|multiplayer)");
    }
}
