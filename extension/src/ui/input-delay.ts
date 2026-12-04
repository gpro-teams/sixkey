// The input delay of every Sixkey screen that something else can put in front of the user: Sixkey's own surface while
// it holds a page's fill request (popup/page-delay.ts). One constant, in a module of its own.
/** Input is ignored for this long after the screen is shown, and after its window gains the focus. */
export const INPUT_DELAY_MS = 600;
