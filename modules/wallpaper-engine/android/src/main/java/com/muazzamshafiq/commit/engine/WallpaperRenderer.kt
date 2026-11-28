package com.muazzamshafiq.commit.engine

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import java.io.File
import java.io.FileOutputStream

/** Draws the year-progress wallpaper. Runs without the JS runtime, so a background job can use it. */
object WallpaperRenderer {
  fun render(
    width: Int,
    height: Int,
    progress: YearProgress,
    style: WallpaperStyle = WallpaperStyle(),
    spec: LayoutSpec = LayoutSpec(),
  ): Bitmap {
    val layout = LayoutCalculator.compute(width, height, progress, spec)
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    canvas.drawColor(style.background)

    val dotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.style = Paint.Style.FILL }
    for (dot in layout.dots) {
      dotPaint.color = style.colorFor(dot.state)
      canvas.drawCircle(dot.cx, dot.cy, dot.radius, dotPaint)
    }

    drawFooter(canvas, layout, FooterText.of(progress), style)
    return bitmap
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

  fun renderToFile(file: File, width: Int, height: Int, progress: YearProgress) {
    val bitmap = render(width, height, progress)
    try {
      file.parentFile?.mkdirs()
      FileOutputStream(file).use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    } finally {
      bitmap.recycle()
    }
  }
}
