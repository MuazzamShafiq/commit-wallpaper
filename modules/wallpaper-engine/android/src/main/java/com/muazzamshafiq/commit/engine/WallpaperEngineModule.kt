package com.muazzamshafiq.commit.engine

import android.content.Context
import android.os.Build
import android.util.DisplayMetrics
import android.view.WindowManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File
import java.util.Calendar

class RenderOptions : Record {
  /** Defaults to today when year, month and day aren't all given. */
  @Field val year: Int? = null
  @Field val month: Int? = null
  @Field val day: Int? = null
}

class WallpaperEngineModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("WallpaperEngine")

    Function("getScreenSize") {
      val (width, height) = screenSize()
      mapOf("width" to width, "height" to height)
    }

    AsyncFunction("renderPreview") { options: RenderOptions ->
      val progress = progressFor(options)
      val (width, height) = screenSize()
      val dir = File(context.cacheDir, "preview").apply { mkdirs() }
      dir.listFiles()?.forEach { it.delete() }
      // A unique name per render, so <Image> doesn't show a cached copy.
      val file = File(dir, "preview-${System.currentTimeMillis()}.png")
      WallpaperRenderer.renderToFile(file, width, height, progress)
      mapOf("uri" to "file://${file.absolutePath}", "width" to width, "height" to height)
    }

    // Dev tool: renders every day of a year for visual QA (see scripts/pull-renders.mjs).
    AsyncFunction("renderYear") { year: Int ->
      val (width, height) = screenSize()
      val dir = File(context.cacheDir, "renders/$year")
      dir.deleteRecursively()
      dir.mkdirs()
      val totalDays = YearProgress(year, 1).totalDays
      for (day in 1..totalDays) {
        val file = File(dir, "day-%03d.png".format(day))
        WallpaperRenderer.renderToFile(file, width, height, YearProgress(year, day))
      }
      mapOf("directory" to dir.absolutePath, "count" to totalDays, "width" to width, "height" to height)
    }
  }

  private fun progressFor(options: RenderOptions): YearProgress {
    val year = options.year
    val month = options.month
    val day = options.day
    if (year != null && month != null && day != null) return YearProgress.of(year, month, day)
    val now = Calendar.getInstance()
    return YearProgress.of(now.get(Calendar.YEAR), now.get(Calendar.MONTH) + 1, now.get(Calendar.DAY_OF_MONTH))
  }

  /** Full physical screen size in portrait, including system bars. */
  private fun screenSize(): Pair<Int, Int> {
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
    return minOf(w, h) to maxOf(w, h)
  }
}
