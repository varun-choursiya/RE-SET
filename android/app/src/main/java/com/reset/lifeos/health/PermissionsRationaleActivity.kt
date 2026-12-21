package com.reset.lifeos.health

import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

/**
 * Required by Android Health Connect (Android 13 & Android 14+ ViewPermissionUsage).
 * Explains transparently how RE:SET uses Health Connect & Samsung Health read access.
 */
class PermissionsRationaleActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val bg = Color.parseColor("#0F0F0E")
        val surface = Color.parseColor("#1B1B19")
        val beige = Color.parseColor("#D6CBB9")
        val muted = Color.parseColor("#9B9588")
        val olive = Color.parseColor("#7E8B6B")

        val root = ScrollView(this).apply {
            setBackgroundColor(bg)
            isFillViewport = true
        }

        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(56, 88, 56, 72)
        }

        container.addView(TextView(this).apply {
            text = "RE:SET · HEALTH PRIVACY"
            textSize = 11f
            letterSpacing = 0.18f
            setTextColor(olive)
        })

        container.addView(TextView(this).apply {
            text = "Why RE:SET requests Health Connect access"
            textSize = 24f
            setTextColor(beige)
            setPadding(0, 20, 0, 28)
        })

        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(surface)
            setPadding(40, 40, 40, 40)
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
        }

        card.addView(TextView(this).apply {
            text = """
                RE:SET requests read-only access to the health metrics you choose to share through Android Health Connect (including data synced from Samsung Health):

                • Steps and distance walked
                • Active calories burned
                • Exercise sessions and workout duration
                • Sleep duration
                • Heart rate and weight (when available)

                How your data is handled:
                • Used solely to display your personal daily rhythm, wellness trackers, and progress inside your RE:SET account.
                • Never sold, shared with advertisers, or used for third-party tracking.
                • Missing or denied metrics are shown as unavailable — RE:SET never invents health numbers.
                • You can revoke any permission at any time from Android Health Connect settings.
            """.trimIndent()
            textSize = 14f
            setLineSpacing(6f, 1.15f)
            setTextColor(muted)
        })

        container.addView(card)

        val closeBtn = Button(this).apply {
            text = "Close"
            setTextColor(bg)
            setBackgroundColor(beige)
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply {
                topMargin = 48
            }
            gravity = Gravity.CENTER
            setOnClickListener { finish() }
        }
        container.addView(closeBtn)

        root.addView(container)
        setContentView(root)
    }
}
