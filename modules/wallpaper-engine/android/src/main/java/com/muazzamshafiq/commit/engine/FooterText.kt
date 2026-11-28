package com.muazzamshafiq.commit.engine

/** The footer line, split into the highlighted part and the muted rest. */
data class FooterText(val highlight: String, val rest: String) {
  val full: String get() = highlight + rest

  companion object {
    private const val SEPARATOR = " · "

    /** Dots design: "350 days left · 4% complete". */
    fun of(progress: YearProgress): FooterText {
      val highlight = when (progress.daysLeft) {
        0 -> "Last day"
        1 -> "1 day left"
        else -> "${progress.daysLeft} days left"
      }
      return FooterText(highlight, "$SEPARATOR${progress.percentComplete}% complete")
    }

    /** Months design: "361d left · 1%". */
    fun compact(progress: YearProgress): FooterText {
      val highlight = if (progress.daysLeft == 0) "Last day" else "${progress.daysLeft}d left"
      return FooterText(highlight, "$SEPARATOR${progress.percentComplete}%")
    }

    fun forDesign(design: WallpaperDesign, progress: YearProgress): FooterText = when (design) {
      WallpaperDesign.DOTS -> of(progress)
      WallpaperDesign.MONTHS -> compact(progress)
    }
  }
}
