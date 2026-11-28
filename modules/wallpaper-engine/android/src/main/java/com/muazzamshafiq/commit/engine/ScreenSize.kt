package com.muazzamshafiq.commit.engine

import android.content.Context
import android.os.Build
import android.util.DisplayMetrics
import android.view.WindowManager

data class ScreenSize(val width: Int, val height: Int) {
  companion object {
    /** Full physical screen size in portrait, including system bars. */
    fun of(context: Context): ScreenSize {
      val windowManager = context.getSystemService(WindowManager::class.java)
      val (w, h) = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        val bounds = windowManager.maximumWindowMetrics.bounds
        bounds.width() to bounds.height()
      } else {
        val metrics = DisplayMetrics()
        @Suppress("DEPRECATION")
        windowManager.defaultDisplay.getRealMetrics(metrics)
        metrics.widthPixels to metrics.heightPixels
      }
      return ScreenSize(minOf(w, h), maxOf(w, h))
    }
  }
}
