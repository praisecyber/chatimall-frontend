package com.chatimall.app;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebSettings;

import androidx.core.splashscreen.SplashScreen;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginHandle;

import ee.forgr.capacitor.social.login.GoogleProvider;
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin;
import ee.forgr.capacitor.social.login.SocialLoginPlugin;

public class MainActivity extends BridgeActivity implements ModifiedMainActivityForSocialLoginPlugin {
    @Override
    public void IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() {}

    @Override
    public void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode < GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MIN || requestCode >= GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MAX) return;

        PluginHandle handle = getBridge() == null ? null : getBridge().getPlugin("SocialLogin");
        if (handle == null || !(handle.getInstance() instanceof SocialLoginPlugin)) return;
        ((SocialLoginPlugin) handle.getInstance()).handleGoogleLoginIntent(requestCode, data);
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(TikTokSharePlugin.class);
        SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        if (BuildConfig.DEBUG && getBridge() != null) {
            getBridge().getWebView().getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }
    }

    @Override
    public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (getBridge() == null) return;

        PluginHandle handle = getBridge().getPlugin("TikTokShare");
        if (handle != null && handle.getInstance() instanceof TikTokSharePlugin) {
            ((TikTokSharePlugin) handle.getInstance()).handleShareResult(intent);
        }
    }
}
