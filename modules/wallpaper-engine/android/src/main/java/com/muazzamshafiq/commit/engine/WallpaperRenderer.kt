package com.muazzamshafiq.commit.engine

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import java.io.File
import java.io.FileOutputStream
import java.util.Calendar

/** Draws the year-progress wallpaper. Runs without the JS runtime, so a background job can use it. */
object WallpaperRenderer {
  fun layoutFor(
    width: Int,
    height: Int,
    progress: YearProgress,
    design: WallpaperDesign,
    firstDayOfWeek: Int,
    adjust: LayoutAdjust = LayoutAdjust.DEFAULT,
  ): WallpaperLayout = when (design) {
    WallpaperDesign.YEAR -> LayoutCalculator.compute(width, height, progress, adjust = adjust)
    WallpaperDesign.MONTHS -> MonthsLayoutCalculator.compute(width, height, progress, firstDayOfWeek, adjust = adjust)
  }

  private data class BackgroundKey(val width: Int, val height: Int, val color: Int, val texture: ThemeTexture)

  // The textured background only depends on size, color and texture, so keep the last one:
  // rendering a whole QA year then generates the texture once instead of 365 times.
  private var cachedKey: BackgroundKey? = null
  private var cachedPixels: IntArray? = null

  @Synchronized
  private fun backgroundPixels(width: Int, height: Int, theme: Theme): IntArray {
    val key = BackgroundKey(width, height, theme.background.color, theme.texture)
    cachedPixels?.let { if (key == cachedKey) return it }
    return TextureGenerator.pixels(width, height, theme.background.color, theme.texture).also {
      cachedKey = key
      cachedPixels = it
    }
  }

  fun render(
    width: Int,
    height: Int,
    progress: YearProgress,
    design: WallpaperDesign = WallpaperDesign.DEFAULT,
    firstDayOfWeek: Int = Calendar.SUNDAY,
    theme: Theme = Theme.DEFAULT,
    adjust: LayoutAdjust = LayoutAdjust.DEFAULT,
  ): Bitmap {
    val style = theme.style()
    val layout = layoutFor(width, height, progress, design, firstDayOfWeek, adjust)
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    bitmap.setPixels(backgroundPixels(width, height, theme), 0, width, 0, 0, width, height)
    val canvas = Canvas(bitmap)

    val dotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.style = Paint.Style.FILL }
    for (dot in layout.dots) {
      dotPaint.color = style.colorFor(dot.state)
      canvas.drawCircle(dot.cx, dot.cy, dot.radius, dotPaint)
    }

    drawLabels(canvas, layout, style)
    if (layout.showFooter) drawFooter(canvas, layout, FooterText.of(progress), style)
    return bitmap
  }

  private fun drawLabels(canvas: Canvas, layout: WallpaperLayout, style: WallpaperStyle) {
    if (layout.labels.isEmpty()) return
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      typeface = Typeface.create("sans-serif", Typeface.NORMAL)
      textSize = layout.labelTextSize
      color = style.mutedText
    }
    val metrics = paint.fontMetrics
    for (label in layout.labels) {
      canvas.drawText(label.text, label.x, label.centerY - (metrics.ascent + metrics.descent) / 2f, paint)
    }
  }

  private fun drawFooter(canvas: Canvas, layout: WallpaperLayout, footer: FooterText, style: WallpaperStyle) {
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
      textSize = layout.textSize
    }
    val highlightWidth = paint.measureText(footer.highlight)
    val totalWidth = highlightWidth + paint.measureText(footer.rest)
    val startX = (layout.width - totalWidth) / 2f
    val metrics = paint.fontMetrics
    val baseline = layout.footerCenterY - (metrics.ascent + metrics.descent) / 2f

    paint.color = style.highlightText
    canvas.drawText(footer.highlight, startX, baseline, paint)
    paint.color = style.mutedText
    canvas.drawText(footer.rest, startX + highlightWidth, baseline, paint)
  }

  fun renderToFile(
    file: File,
    width: Int,
    height: Int,
    progress: YearProgress,
    design: WallpaperDesign,
    firstDayOfWeek: Int,
    theme: Theme,
    adjust: LayoutAdjust,
  ) {
    val bitmap = render(width, height, progress, design, firstDayOfWeek, theme, adjust)
    try {
      file.parentFile?.mkdirs()
      FileOutputStream(file).use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    } finally {
      bitmap.recycle()
    }
  }
}
