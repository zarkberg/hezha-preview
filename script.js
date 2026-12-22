(() => {
  const form = document.querySelector("#intake-form");
  const steps = Array.from(document.querySelectorAll(".wizard-step"));
  const transcript = document.querySelector("#transcript");
  const result = document.querySelector("#summary-result");
  const summaryText = document.querySelector("#summary-text");
  const copyStatus = document.querySelector("#copy-status");
  const routeFill = document.querySelector("[data-route-fill]");
  const routeStations = Array.from(document.querySelectorAll("[data-route-station]"));
  const fields = Array.from(form.querySelectorAll("input, textarea, select"));
  const labels = {
    topic: "需求主题",
    pain: "当前流程与痛点",
    outcome: "期望结果",
    systems: "现有系统或数据",
    budget: "预算范围",
    timing: "期望时间",
    name: "称呼",
    contact: "联系方式",
  };
  let currentStep = 0;

  function fieldError(field) {
    if (field.type === "checkbox" && field.required && !field.checked) {
      return "请先同意内容发送说明，再提交。";
    }
    if (field.required && !field.value.trim()) {
      return "请填写这一项，再继续。";
    }
    if (field.value.trim() && field.minLength > 0 && field.value.trim().length < field.minLength) {
      return field.name === "pain"
        ? "请再补充一些当前流程或卡点，让问题更容易理解。"
        : "请再补充一些内容，方便理解你的期望。";
    }
    return "";
  }

  function updateFieldState(field, showError) {
    const error = fieldError(field);
    const errorNode = document.querySelector(`#${field.id}-error`);
    if (showError && error) {
      field.setAttribute("aria-invalid", "true");
      if (errorNode) {
        errorNode.textContent = error;
        errorNode.hidden = false;
      }
      return false;
    }

    field.removeAttribute("aria-invalid");
    if (errorNode) {
      errorNode.textContent = "";
      errorNode.hidden = true;
    }
    return true;
  }

  function validateStep(stepIndex) {
    const stepFields = Array.from(steps[stepIndex].querySelectorAll("input, textarea, select"));
    let firstInvalid = null;
    let valid = true;

    stepFields.forEach((field) => {
      if (!updateFieldState(field, true)) {
        valid = false;
        firstInvalid ||= field;
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
    }
    return valid;
  }

  function stepSummary(stepIndex) {
    const names = [
      ["topic", "pain"],
      ["outcome", "systems"],
      ["budget", "timing"],
      ["name", "contact"],
    ][stepIndex];
    return names
      .map((name) => {
        const field = form.elements.namedItem(name);
        if (!field || typeof field.value !== "string") return "";
        const value = field.value.trim();
        return value ? `${labels[name]}：${value}` : "";
      })
      .filter(Boolean)
      .join(" · ");
  }

  function renderTranscript() {
    transcript.replaceChildren();
    for (let index = 0; index < currentStep; index += 1) {
      const row = document.createElement("div");
      row.className = "transcript-row";
      const value = document.createElement("span");
      value.className = "transcript-value";
      value.textContent = stepSummary(index);
      value.title = stepSummary(index);
      const label = document.createElement("span");
      label.className = "transcript-label";
      label.textContent = ["问题", "目标", "条件", "联系"][index];
      const edit = document.createElement("button");
      edit.className = "transcript-edit";
      edit.type = "button";
      edit.dataset.goStep = String(index);
      edit.textContent = "修改";
      edit.setAttribute("aria-label", `${label.textContent}：返回修改`);
      row.append(label, value, edit);
      transcript.append(row);
    }
    transcript.hidden = currentStep === 0;
  }

  function updateRoute() {
    routeFill.style.transform = `scaleX(${currentStep / (steps.length - 1)})`;
    routeStations.forEach((station, index) => {
      station.classList.toggle("is-current", index === currentStep);
      station.classList.toggle("is-complete", index < currentStep);
      if (index === currentStep) {
        station.setAttribute("aria-current", "step");
      } else {
        station.removeAttribute("aria-current");
      }
    });
  }

  function showStep(nextStep, shouldFocus = true) {
    currentStep = nextStep;
    steps.forEach((step, index) => {
      step.hidden = index !== currentStep;
    });
    result.hidden = true;
    form.hidden = false;
    renderTranscript();
    updateRoute();
    copyStatus.textContent = "";
    if (shouldFocus) {
      steps[currentStep].querySelector("h2").focus();
    }
  }

  window.addEventListener("pageshow", () => {
    form.reset();
    summaryText.value = "";
    showStep(0, false);
  });

  document.querySelectorAll('a[href="#intake-title"]').forEach((link) => {
    link.addEventListener("click", () => {
      if (currentStep !== 0 || form.hidden) {
        showStep(0, false);
      }
    });
  });

  function createSummary() {
    const values = new FormData(form);
    // FormData 取不到的键返回 null，统一兜底为空串再 trim
    const read = (name) => String(values.get(name) ?? "").trim();
    const lines = [
      "赫匝 · 需求梳理摘要",
      "",
      `需求主题：${read("topic")}`,
      `当前流程与痛点：${read("pain")}`,
      `期望结果：${read("outcome")}`,
      `现有系统或数据：${read("systems") || "未填写"}`,
      `预算范围：${read("budget") || "未填写"}`,
      `期望时间：${read("timing") || "未填写"}`,
      `称呼：${read("name") || "未提供"}`,
      `联系方式：${read("contact") || "未提供"}`,
      "",
      "请自行保存本摘要。如需人工跟进，请发送至 wonstone@agent.qq.com。",
    ];
    return lines.join("\n");
  }

  form.addEventListener("input", (event) => {
    if (event.target.matches("input, textarea, select")) {
      updateFieldState(event.target, false);
    }
  });

  form.addEventListener("change", (event) => {
    if (event.target.matches("input, textarea, select")) {
      updateFieldState(event.target, false);
    }
  });

  form.addEventListener("click", (event) => {
    const nextButton = event.target.closest("[data-next]");
    const backButton = event.target.closest("[data-back]");
    if (nextButton && validateStep(currentStep)) {
      showStep(Math.min(currentStep + 1, steps.length - 1));
    }
    if (backButton) {
      showStep(Math.max(currentStep - 1, 0));
    }
  });

  transcript.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-go-step]");
    if (editButton) {
      showStep(Number(editButton.dataset.goStep));
    }
  });

  const RECEIVER = "wonstone@agent.qq.com";
  const ENDPOINT = `https://formsubmit.co/ajax/${RECEIVER}`;

  async function submitToReceiver() {
    const values = new FormData(form);
    const read = (name) => String(values.get(name) ?? "").trim();
    const contact = read("contact");
    const payload = {
      topic: read("topic"),
      pain: read("pain"),
      outcome: read("outcome"),
      systems: read("systems"),
      budget: read("budget"),
      timing: read("timing"),
      name: read("name"),
      contact,
      _subject: "丸石FDE · 新需求梳理",
      _template: "table",
      _captcha: "false",
      _blacklist: "spammy pattern, banned term",
    };
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
      payload._replyto = contact;
    }
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json().catch(() => ({}));
    if (data.success === "false" || data.success === false) throw new Error("receiver rejected");
    return true;
  }

  const mailFallback = document.querySelector("#mail-fallback");

  function showResult(position, title, explanation, offerMailFallback = false) {
    summaryText.value = createSummary();
    if (offerMailFallback) {
      mailFallback.href = "mailto:" + RECEIVER
        + "?subject=" + encodeURIComponent("丸石FDE · 需求梳理摘要")
        + "&body=" + encodeURIComponent(summaryText.value);
      mailFallback.style.display = "inline-block";
    } else {
      mailFallback.style.display = "none";
    }
    form.hidden = true;
    transcript.hidden = true;
    result.hidden = false;
    result.querySelector(".step-position").textContent = position;
    result.querySelector("h2").textContent = title;
    result.querySelector(".result-explanation").textContent = explanation;
    copyStatus.textContent = "";
    updateRoute();
    result.querySelector("h2").focus();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = event.submitter || form.querySelector('[type="submit"]');
    if (submitButton && submitButton.disabled) return;
    if (!validateStep(currentStep)) {
      return;
    }
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "正在提交…";
    }
    try {
      await submitToReceiver();
      showResult(
        "提交成功",
        "需求已提交",
        "内容已发送至 wonstone@agent.qq.com，我们将在 3 个工作日内回复。下方为提交摘要，可自行保存。"
      );
    } catch (error) {
      showResult(
        "发送未成功",
        "自动提交未成功",
        "自动提交未成功。请点击下方按钮用邮件客户端发送摘要至 wonstone@agent.qq.com，或返回表单重试。",
        true
      );
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "提交需求并查看摘要";
      }
    }
  });

  document.querySelector("#edit-summary").addEventListener("click", () => {
    showStep(steps.length - 1);
  });

  document.querySelector("#copy-summary").addEventListener("click", async () => {
    try {
      if (!navigator.clipboard || !window.isSecureContext) {
        throw new Error("Clipboard access is unavailable in this context.");
      }
      await navigator.clipboard.writeText(summaryText.value);
      copyStatus.textContent = "摘要已复制到剪贴板。";
    } catch (error) {
      summaryText.focus();
      summaryText.select();
      copyStatus.textContent = "浏览器未允许自动复制。摘要已选中，请使用 Ctrl+C（Mac 使用 Command+C）手动复制。";
    }
  });
})();
