# RE:SET Release R8 / ProGuard Keep Rules

# Preserve line numbers, Kotlin metadata & annotations for reflection
-keepattributes SourceFile,LineNumberTable
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,RuntimeVisibleAnnotations
-keep class kotlin.Metadata { *; }

# Android WebView JavaScript bridge
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Full Capacitor core & official plugins (prevents Bridge / PluginHandle stripping)
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod public *;
    @com.getcapacitor.annotation.PermissionCallback public *;
    @com.getcapacitor.annotation.ActivityCallback public *;
}
-keep public class * extends com.getcapacitor.Plugin { *; }

# RE:SET custom native Android plugins & Glance widgets
-keep class com.reset.lifeos.** { *; }

# Capacitor Firebase Authentication, Firebase Auth & Google Credential Manager
-keep class io.capawesome.capacitorjs.plugins.firebase.authentication.** { *; }
-keep class com.google.firebase.** { *; }
-keep class androidx.credentials.** { *; }
-keep class com.google.android.libraries.identity.googleid.** { *; }

# AndroidX Health Connect records & client
-keep class androidx.health.connect.client.** { *; }

# Jetpack Glance & WorkManager
-keep class androidx.glance.** { *; }
-keep class * extends androidx.glance.appwidget.GlanceAppWidgetReceiver { *; }
-keep class * extends androidx.work.CoroutineWorker { *; }
