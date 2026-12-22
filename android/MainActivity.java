package ru.mapsstoried.app;
import android.app.Activity;
import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.webkit.*;
import android.content.Intent;
import android.net.Uri;
import java.io.*;
public class MainActivity extends Activity {
 WebView webView; ValueCallback<Uri[]> fileChooserCallback;
 PermissionRequest cameraRequest;
 @Override public void onCreate(Bundle savedState){
  super.onCreate(savedState);
  webView=new WebView(this); webView.setBackgroundColor(0xFFF3F4F2); setContentView(webView);
  webView.getSettings().setJavaScriptEnabled(true);
  webView.getSettings().setDomStorageEnabled(true);
  webView.getSettings().setCacheMode(WebSettings.LOAD_DEFAULT);
  webView.getSettings().setAllowFileAccess(false);
  webView.getSettings().setAllowContentAccess(true);
  webView.getSettings().setUserAgentString(webView.getSettings().getUserAgentString()+" MapSStoried/2.0");
  webView.setWebViewClient(new WebViewClient(){
   @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
    Uri requestUrl=request.getUrl();
    if("appassets.androidplatform.net".equals(requestUrl.getHost())){
     String assetPath=requestUrl.getPath();
     if("/photo-cache".equals(assetPath))return cachedPhoto(requestUrl.getQueryParameter("src"));
     if(assetPath!=null && assetPath.matches("/photos/[a-zA-Z0-9-]+\\.(jpg|png)"))try{return new WebResourceResponse(assetPath.endsWith(".png")?"image/png":"image/jpeg",null,getAssets().open(assetPath.substring(1)));}catch(IOException e){}
     if("/index.html".equals(assetPath)||"/leaflet.js".equals(assetPath)||"/leaflet.css".equals(assetPath)||"/history-tools.js".equals(assetPath))try{return new WebResourceResponse(assetPath.endsWith(".js")?"application/javascript":assetPath.endsWith(".css")?"text/css":"text/html","UTF-8",getAssets().open(assetPath.substring(1)));}catch(IOException e){}
    }
    return null;
   }
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
    if("appassets.androidplatform.net".equals(request.getUrl().getHost()))return false;
    if("mapsstoried".equals(request.getUrl().getScheme()) && "share".equals(request.getUrl().getHost())){
     Intent shareIntent=new Intent(Intent.ACTION_SEND);shareIntent.setType("text/plain");shareIntent.putExtra(Intent.EXTRA_TEXT,request.getUrl().getQueryParameter("text"));startActivity(Intent.createChooser(shareIntent,"Поделиться местом"));return true;
    }
    if("https".equals(request.getUrl().getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,request.getUrl()));}catch(Exception e){}
    return true;
   }
  });
  webView.setWebChromeClient(new WebChromeClient(){
   @Override public void onPermissionRequest(PermissionRequest request){
    if(!"https".equals(request.getOrigin().getScheme())||!"appassets.androidplatform.net".equals(request.getOrigin().getHost())){request.deny();return;}
    boolean video=false;for(String resource:request.getResources())if(PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource))video=true;
    if(!video){request.deny();return;}
    if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED){request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});return;}
    if(cameraRequest!=null){request.deny();return;}
    cameraRequest=request;requestPermissions(new String[]{Manifest.permission.CAMERA},13);
   }
   @Override public void onPermissionRequestCanceled(PermissionRequest request){if(cameraRequest==request)cameraRequest=null;}
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams chooserParams){
    if(fileChooserCallback!=null)fileChooserCallback.onReceiveValue(null); fileChooserCallback=callback;
    try{startActivityForResult(chooserParams.createIntent(),12);return true;}catch(Exception e){fileChooserCallback.onReceiveValue(null);fileChooserCallback=null;return false;}
   }
  });
  webView.loadUrl("https://appassets.androidplatform.net/index.html");
 }
 private WebResourceResponse cachedPhoto(String source){
  if(source==null || source.length()>1000)return null;
  try{
   java.net.URL url=new java.net.URL(source);
   if(!"https".equals(url.getProtocol()) || !"commons.wikimedia.org".equals(url.getHost()) || !url.getPath().startsWith("/wiki/Special:FilePath/"))return null;
   String cacheKey=java.util.UUID.nameUUIDFromBytes(source.getBytes("UTF-8")).toString();
   File cacheDirectory=new File(getFilesDir(),"photo-cache");cacheDirectory.mkdirs();
   File file=new File(cacheDirectory,cacheKey+".jpg");
   if(file.isFile()&&file.length()>0)return new WebResourceResponse("image/jpeg",null,new FileInputStream(file));
   java.net.HttpURLConnection connection=null;
   for(int i=0;i<5;i++){
    String host=url.getHost();
    if(!"https".equals(url.getProtocol())||!("commons.wikimedia.org".equals(host)||"upload.wikimedia.org".equals(host)||"thumb.wikimedia.org".equals(host)))return null;
    connection=(java.net.HttpURLConnection)url.openConnection();connection.setConnectTimeout(7000);connection.setReadTimeout(10000);connection.setInstanceFollowRedirects(false);
    connection.setRequestProperty("User-Agent","MapSStoried/2.0 educational map (https://github.com/2KirKa2/history-map)");
    int status=connection.getResponseCode();
    if(status>=300&&status<400){String location=connection.getHeaderField("Location");connection.disconnect();if(location==null)return null;url=new java.net.URL(url,location);connection=null;continue;}
    if(status!=200){connection.disconnect();return null;}break;
   }
   if(connection==null)return null;
   String mimeType=connection.getContentType();if(mimeType==null||!mimeType.startsWith("image/jpeg")){connection.disconnect();return null;}
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] buffer=new byte[8192];
   try(InputStream input=connection.getInputStream()){int bytesRead;while((bytesRead=input.read(buffer))!=-1){if(bytes.size()+bytesRead>2500000)return null;bytes.write(buffer,0,bytesRead);}}finally{connection.disconnect();}
   byte[] imageBytes=bytes.toByteArray();if(imageBytes.length<4||imageBytes[0]!=(byte)0xff||imageBytes[1]!=(byte)0xd8)return null;
   long usedBytes=0;File[] entries=cacheDirectory.listFiles();if(entries!=null)for(File cachedFile:entries)usedBytes+=cachedFile.length();
   if(usedBytes+imageBytes.length<80L*1024*1024){File temporaryFile=File.createTempFile("photo-",".tmp",cacheDirectory);try(FileOutputStream output=new FileOutputStream(temporaryFile)){output.write(imageBytes);}if(!temporaryFile.renameTo(file))temporaryFile.delete();}
   return new WebResourceResponse("image/jpeg",null,new ByteArrayInputStream(imageBytes));
  }catch(Exception e){return null;}
 }
 @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] grantResults){
  super.onRequestPermissionsResult(requestCode,permissions,grantResults);
  if(requestCode==13&&cameraRequest!=null){PermissionRequest request=cameraRequest;cameraRequest=null;if(grantResults.length>0&&grantResults[0]==PackageManager.PERMISSION_GRANTED)request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else request.deny();}
 }
 @Override protected void onDestroy(){if(cameraRequest!=null){cameraRequest.deny();cameraRequest=null;}super.onDestroy();}
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==12&&fileChooserCallback!=null){fileChooserCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));fileChooserCallback=null;}
 }
 @Override public void onBackPressed(){if(webView.canGoBack())webView.goBack();else super.onBackPressed();}
}