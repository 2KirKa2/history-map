package ru.mapsstoried.app;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.content.Intent;
import android.net.Uri;
import java.io.*;
public class MainActivity extends Activity {
 WebView w; ValueCallback<Uri[]> chooser;
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  w=new WebView(this); w.setBackgroundColor(0xFFF3F4F2); setContentView(w);
  w.getSettings().setJavaScriptEnabled(true);
  w.getSettings().setDomStorageEnabled(true);
  w.getSettings().setCacheMode(WebSettings.LOAD_DEFAULT);
  w.getSettings().setAllowFileAccess(false);
  w.getSettings().setAllowContentAccess(true);
  w.getSettings().setUserAgentString(w.getSettings().getUserAgentString()+" MapSStoried/2.0");
  w.setWebViewClient(new WebViewClient(){
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();
    if("appassets.androidplatform.net".equals(u.getHost())){
     String p=u.getPath();
     if(p!=null && p.matches("/photos/[a-zA-Z0-9-]+\\.(jpg|png)"))try{return new WebResourceResponse(p.endsWith(".png")?"image/png":"image/jpeg",null,getAssets().open(p.substring(1)));}catch(IOException e){}
     if("/index.html".equals(p)||"/leaflet.js".equals(p)||"/leaflet.css".equals(p))try{return new WebResourceResponse(p.endsWith(".js")?"application/javascript":p.endsWith(".css")?"text/css":"text/html","UTF-8",getAssets().open(p.substring(1)));}catch(IOException e){}
    }
    return null;
   }
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    if("appassets.androidplatform.net".equals(r.getUrl().getHost()))return false;
    if("mapsstoried".equals(r.getUrl().getScheme()) && "share".equals(r.getUrl().getHost())){
     Intent send=new Intent(Intent.ACTION_SEND);send.setType("text/plain");send.putExtra(Intent.EXTRA_TEXT,r.getUrl().getQueryParameter("text"));startActivity(Intent.createChooser(send,"Поделиться местом"));return true;
    }
    if("https".equals(r.getUrl().getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl()));}catch(Exception e){}
    return true;
   }
  });
  w.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(chooser!=null)chooser.onReceiveValue(null); chooser=cb;
    try{startActivityForResult(p.createIntent(),12);return true;}catch(Exception e){chooser.onReceiveValue(null);chooser=null;return false;}
   }
  });
  w.loadUrl("https://appassets.androidplatform.net/index.html");
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==12&&chooser!=null){chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));chooser=null;}
 }
 @Override public void onBackPressed(){if(w.canGoBack())w.goBack();else super.onBackPressed();}
}