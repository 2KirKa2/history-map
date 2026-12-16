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
     if("/photo-cache".equals(p))return cachedPhoto(u.getQueryParameter("src"));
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
 private WebResourceResponse cachedPhoto(String source){
  if(source==null || source.length()>1000)return null;
  try{
   java.net.URL url=new java.net.URL(source);
   if(!"https".equals(url.getProtocol()) || !"commons.wikimedia.org".equals(url.getHost()) || !url.getPath().startsWith("/wiki/Special:FilePath/"))return null;
   String key=java.util.UUID.nameUUIDFromBytes(source.getBytes("UTF-8")).toString();
   File dir=new File(getFilesDir(),"photo-cache");dir.mkdirs();
   File file=new File(dir,key+".jpg");
   if(file.isFile()&&file.length()>0)return new WebResourceResponse("image/jpeg",null,new FileInputStream(file));
   java.net.HttpURLConnection conn=null;
   for(int i=0;i<5;i++){
    String host=url.getHost();
    if(!"https".equals(url.getProtocol())||!("commons.wikimedia.org".equals(host)||"upload.wikimedia.org".equals(host)||"thumb.wikimedia.org".equals(host)))return null;
    conn=(java.net.HttpURLConnection)url.openConnection();conn.setConnectTimeout(7000);conn.setReadTimeout(10000);conn.setInstanceFollowRedirects(false);
    conn.setRequestProperty("User-Agent","MapSStoried/2.0 educational map (https://github.com/2KirKa2/history-map)");
    int status=conn.getResponseCode();
    if(status>=300&&status<400){String location=conn.getHeaderField("Location");conn.disconnect();if(location==null)return null;url=new java.net.URL(url,location);conn=null;continue;}
    if(status!=200){conn.disconnect();return null;}break;
   }
   if(conn==null)return null;
   String mime=conn.getContentType();if(mime==null||!mime.startsWith("image/jpeg")){conn.disconnect();return null;}
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] buffer=new byte[8192];
   try(InputStream in=conn.getInputStream()){int n;while((n=in.read(buffer))!=-1){if(bytes.size()+n>2500000)return null;bytes.write(buffer,0,n);}}finally{conn.disconnect();}
   byte[] raw=bytes.toByteArray();if(raw.length<4||raw[0]!=(byte)0xff||raw[1]!=(byte)0xd8)return null;
   long used=0;File[] entries=dir.listFiles();if(entries!=null)for(File f:entries)used+=f.length();
   if(used+raw.length<80L*1024*1024){File temp=File.createTempFile("photo-",".tmp",dir);try(FileOutputStream out=new FileOutputStream(temp)){out.write(raw);}if(!temp.renameTo(file))temp.delete();}
   return new WebResourceResponse("image/jpeg",null,new ByteArrayInputStream(raw));
  }catch(Exception e){return null;}
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==12&&chooser!=null){chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));chooser=null;}
 }
 @Override public void onBackPressed(){if(w.canGoBack())w.goBack();else super.onBackPressed();}
}