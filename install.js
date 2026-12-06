"use strict";

if (window.isSecureContext && /^https?:$/.test(location.protocol) && "serviceWorker" in navigator) {
  const tools = document.querySelector("#mobile-tools");
  const status = document.querySelector("#offline-status");
  const install = document.querySelector("#install-app");
  let installPrompt;

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    install.hidden = false;
  });
  install.addEventListener("click", async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = null;
    install.hidden = true;
    await prompt.prompt();
  });
  window.addEventListener("appinstalled", () => { install.hidden = true; });

  tools.hidden = false;
  status.textContent = "오프라인 학습 자료를 저장하는 중…";
  const ready = () => { status.textContent = "오프라인 학습 준비 완료"; };
  const failed = () => { status.textContent = "오프라인 저장을 마치려면 온라인에서 새로고침하세요."; };
  navigator.serviceWorker.addEventListener("controllerchange", ready);
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(registration => {
    if (registration.active) {
      ready();
      return;
    }
    const watch = worker => {
      if (!worker) return;
      const check = () => {
        if (worker.state === "activated") ready();
        if (worker.state === "redundant" && !navigator.serviceWorker.controller) failed();
      };
      worker.addEventListener("statechange", check);
      check();
    };
    watch(registration.installing || registration.waiting);
    registration.addEventListener("updatefound", () => watch(registration.installing));
  }).catch(failed);
}
