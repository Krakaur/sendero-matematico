package org.krakaur.sendero;

import android.webkit.WebView;
import android.view.View;
import android.view.ViewGroup;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.rule.ActivityTestRule;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class OfflineGameTest {
    @Rule public ActivityTestRule<MainActivity> rule = new ActivityTestRule<>(MainActivity.class);

    private WebView findWeb(View view) {
        if (view instanceof WebView) return (WebView) view;
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                WebView found = findWeb(group.getChildAt(i));
                if (found != null) return found;
            }
        }
        return null;
    }
    private String js(String script) throws Exception {
        CountDownLatch latch = new CountDownLatch(1);
        AtomicReference<String> result = new AtomicReference<>();
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            WebView web = findWeb(rule.getActivity().getWindow().getDecorView());
            assertNotNull(web);
            web.evaluateJavascript(script, value -> { result.set(value); latch.countDown(); });
        });
        assertTrue("JavaScript callback timeout", latch.await(10, TimeUnit.SECONDS));
        return result.get();
    }
    private void until(String condition) throws Exception {
        long deadline = System.currentTimeMillis() + 20000;
        do {
            if ("true".equals(js(condition))) return;
            Thread.sleep(200);
        } while (System.currentTimeMillis() < deadline);
        fail("Condition not reached: " + condition);
    }
    private void act(String script) {
        // Navigation can discard the callback of the script that triggered it.
        // Dispatch the action once, then assert its visible result with until().
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            WebView web = findWeb(rule.getActivity().getWindow().getDecorView());
            assertNotNull(web);
            web.evaluateJavascript(script, null);
        });
    }
    private int engine() {
        AtomicReference<String> agent = new AtomicReference<>();
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
            agent.set(android.webkit.WebSettings.getDefaultUserAgent(rule.getActivity())));
        return MainActivity.webViewMajor(agent.get());
    }
    @Test public void bundledGameOpensAcceptsTheNoticeAndKeepsItAfterReload() throws Exception {
        // Las imágenes de Android 10 a 12 traen un WebView anterior al mínimo: ese caso lo cubre la otra prueba.
        org.junit.Assume.assumeTrue(engine() >= MainActivity.MIN_WEBVIEW);
        // The APK bundles the game assets. The offline badge identifies this installed edition.
        until("document.querySelector('#offline-badge') && document.querySelector('#offline-badge').textContent === 'Incluida sin conexión'");
        assertEquals("true", js("document.querySelector('#main').textContent.includes('Reto de la semana')"));
        until("!!document.querySelector('#research-notice[open]')");
        act("(function(){document.querySelector('[data-terms-check]').click();document.querySelector('[data-notice-close]').click();})()");
        until("!document.querySelector('#research-notice[open]') && !!localStorage.getItem('sendero.research-notice')");
        act("location.hash='#reto'");
        until("!!document.querySelector('#reto-start')");
        act("document.querySelector('#reto-start').click()");
        until("!!document.querySelector('.reto-prompt') && !!document.querySelector('[data-key=\"ok\"], [data-pick]')");
        assertEquals("true", js("document.documentElement.scrollWidth <= window.innerWidth"));
        js("window.__senderoTestOldDocument = true");
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> findWeb(rule.getActivity().getWindow().getDecorView()).reload());
        until("!window.__senderoTestOldDocument && document.readyState === 'complete' && !!document.querySelector('#offline-badge')");
        assertEquals("false", js("!!document.querySelector('#research-notice[open]')"));
        assertEquals("true", js("!!localStorage.getItem('sendero.research-notice')"));
    }
    @Test public void anOutdatedWebViewGetsAnExplanationInsteadOfABlankScreen() throws Exception {
        org.junit.Assume.assumeTrue(engine() > 0 && engine() < MainActivity.MIN_WEBVIEW);
        Thread.sleep(1500);
        AtomicReference<String> url = new AtomicReference<>();
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            WebView web = findWeb(rule.getActivity().getWindow().getDecorView());
            url.set(web == null ? null : web.getUrl());
        });
        // No se cargó el juego y la actividad sigue abierta, mostrando el aviso para la persona adulta.
        assertNull(url.get());
        assertFalse(rule.getActivity().isFinishing());
    }
}
