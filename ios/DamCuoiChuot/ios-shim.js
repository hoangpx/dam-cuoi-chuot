/* Injected by the iOS app at document start. The game itself is unchanged; this only hides the web-only
   "add to home screen" prompts, which make no sense inside an app. */
(function () {
  window.__DCC_IOS_APP = true;
  var css = document.createElement('style');
  css.textContent = '#bInstall,#install,#instPeek,#instArrow{display:none!important}*{-webkit-touch-callout:none}';
  (document.head || document.documentElement).appendChild(css);
})();
