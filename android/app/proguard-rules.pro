-keepattributes *Annotation*
-keepattributes SourceFile,LineNumberTable
-keepclassmembers,allowobfuscation class * {
  @android.webkit.JavascriptInterface <methods>;
}
-dontwarn com.getcapacitor.**
