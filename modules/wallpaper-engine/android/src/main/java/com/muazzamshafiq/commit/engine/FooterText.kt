package com.muazzamshafiq.commit.engine

/**
 * The footer line, split into the highlighted part and the muted rest. Both designs use the same
 * footer: "350 days left · 4% complete".
 */
data class FooterText(val highlight: String, val rest: String) {
  val full: String get() = highlight + rest

  companion object {
    private const val SEPARATOR = " · "

    fun of(progress: YearProgress): FooterText {
      val highlight = when (progress.daysLeft) {
        0 -> "Last day"
        1 -> "1 day left"
        else -> "${progress.daysLeft} days left"
      }
      return FooterText(highlight, "$SEPARATOR${progress.percentComplete}% complete")
    }
  }
}
