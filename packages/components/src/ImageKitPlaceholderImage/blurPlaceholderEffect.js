// Material Design's site's thumbnail placeholder (m3.material.io `.thumb-container.blur-bg`, measured 2026-12-04;
// owner: identical replica): its `::after` blurs the copy behind it by 8 (`backdrop-filter: blur(8px)`) and runs
// `blur 3s ease` once, `filter: blur(50px)` to `blur(8px)`. Shared by the web's and the apps' BlurPlaceholder.
export const BACKDROP_BLUR = 8;
export const BLUR_ANIMATION = Object.freeze({ from: 50, to: 8, duration: 3000 });
