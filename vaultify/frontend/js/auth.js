document.addEventListener("DOMContentLoaded", () => {

  /* ---------- shared: show/hide password ---------- */
  function wireToggle(btnId, inputId) {
    const btn = document.getElementById(btnId);
    const input = document.getElementById(inputId);
    if (!btn || !input) return;
    btn.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
    });
  }
  wireToggle("pwToggle", "password");
  wireToggle("pwToggle1", "signupPassword");
  wireToggle("pwToggle2", "confirmPassword");

  function setError(fieldId, show) {
    const field = document.getElementById(fieldId);
    if (field) field.classList.toggle("has-error", show);
  }

  function setLoading(btn, loading) {
    if (!btn) return;
    btn.classList.toggle("btn-loading", loading);
    btn.disabled = loading;
  }

  /* ==================================================
     LOGIN PAGE
  ================================================== */
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    document.getElementById("forgotLink")?.addEventListener("click", (e) => {
      e.preventDefault();
      UI.toast("Password reset link sent if the account exists.", "info");
    });

    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;

      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      setError("fEmail", !emailOk);
      setError("fPassword", password.length === 0);
      if (!emailOk || password.length === 0) return;

      const btn = document.getElementById("loginBtn");
      setLoading(btn, true);
      try {
        await API.Auth.login({ email, password });
        UI.toast("Welcome back — redirecting to your dashboard.", "success");
        setTimeout(() => (window.location.href = "dashboard.html"), 700);
      } catch (err) {
        UI.toast(err.message, "error");
        setLoading(btn, false);
      }
    });
  }

  /* ==================================================
     SIGNUP PAGE
  ================================================== */
  const signupForm = document.getElementById("signupForm");
  if (signupForm) {
    const pwInput = document.getElementById("signupPassword");
    const meterBars = document.querySelectorAll(".pw-meter span");
    const meterLabel = document.getElementById("pwLabel");
    const levels = [
      { label: "Use 8+ characters with a number and symbol", color: "var(--border)" },
      { label: "Weak", color: "var(--danger)" },
      { label: "Fair", color: "var(--warning)" },
      { label: "Good", color: "var(--primary)" },
      { label: "Strong", color: "var(--success)" },
    ];

    function scorePassword(pw) {
      let score = 0;
      if (pw.length >= 8) score++;
      if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
      if (/\d/.test(pw)) score++;
      if (/[^A-Za-z0-9]/.test(pw)) score++;
      return score;
    }

    pwInput?.addEventListener("input", () => {
      const score = pwInput.value ? scorePassword(pwInput.value) : 0;
      meterBars.forEach((bar, i) => {
        bar.style.background = i < score ? levels[score].color : "var(--border)";
      });
      meterLabel.textContent = levels[score].label;
      meterLabel.style.color = score ? levels[score].color : "var(--text-muted)";
    });

    let pendingEmail = "";

    signupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fullName = document.getElementById("fullName").value.trim();
      const email = document.getElementById("signupEmail").value.trim();
      const password = document.getElementById("signupPassword").value;
      const confirm = document.getElementById("confirmPassword").value;

      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      const nameOk = fullName.length > 1;
      const pwOk = password.length >= 8;
      const matchOk = password === confirm && confirm.length > 0;

      setError("fName", !nameOk);
      setError("fSignupEmail", !emailOk);
      setError("fConfirmPassword", !matchOk);
      if (!nameOk || !emailOk || !pwOk || !matchOk) {
        if (!pwOk) UI.toast("Password must be at least 8 characters.", "error");
        return;
      }

      const btn = document.getElementById("signupBtn");
      setLoading(btn, true);
      try {
        await API.Auth.signup({ fullName, email, password });
        pendingEmail = email;
        document.getElementById("otpEmailTarget").textContent = email;
        goToStep("stepOtp");
        startOtpTimer();
        UI.toast("Verification code sent to your email.", "success");
      } catch (err) {
        UI.toast(err.message, "error");
      } finally {
        setLoading(btn, false);
      }
    });

    /* --- step switching --- */
    function goToStep(id) {
      ["stepForm", "stepOtp", "stepSuccess"].forEach((s) => {
        document.getElementById(s).style.display = s === id ? "block" : "none";
      });
    }

    /* --- OTP inputs: auto-advance, paste support --- */
    const otpInputs = Array.from(document.querySelectorAll("#otpInputs input"));
    otpInputs.forEach((input, i) => {
      input.addEventListener("input", () => {
        input.value = input.value.replace(/\D/g, "");
        if (input.value && otpInputs[i + 1]) otpInputs[i + 1].focus();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !input.value && otpInputs[i - 1]) otpInputs[i - 1].focus();
      });
      input.addEventListener("paste", (e) => {
        const text = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6);
        if (!text) return;
        e.preventDefault();
        text.split("").forEach((ch, idx) => { if (otpInputs[idx]) otpInputs[idx].value = ch; });
        otpInputs[Math.min(text.length, 6) - 1]?.focus();
      });
    });

    /* --- countdown timer --- */
    let timerId;
    function startOtpTimer() {
      let seconds = 300;
      const countdownEl = document.getElementById("otpCountdown");
      const resendBtn = document.getElementById("resendBtn");
      resendBtn.disabled = true;
      clearInterval(timerId);
      timerId = setInterval(() => {
        seconds--;
        const m = String(Math.floor(seconds / 60)).padStart(2, "0");
        const s = String(seconds % 60).padStart(2, "0");
        countdownEl.textContent = `${m}:${s}`;
        if (seconds <= 0) {
          clearInterval(timerId);
          countdownEl.textContent = "expired";
          resendBtn.disabled = false;
        }
      }, 1000);
    }

    document.getElementById("resendBtn")?.addEventListener("click", async () => {
      await API.Auth.resendOtp(pendingEmail);
      UI.toast("A new code has been sent.", "info");
      startOtpTimer();
      otpInputs.forEach((i) => (i.value = ""));
      otpInputs[0].focus();
    });

    document.getElementById("verifyBtn")?.addEventListener("click", async () => {
      const code = otpInputs.map((i) => i.value).join("");
      if (code.length !== 6) {
        UI.toast("Enter the full 6-digit code.", "error");
        return;
      }
      const btn = document.getElementById("verifyBtn");
      setLoading(btn, true);
      try {
        await API.Auth.verifyOtp(pendingEmail, code);
        clearInterval(timerId);
        goToStep("stepSuccess");
        setTimeout(() => (window.location.href = "login.html"), 1800);
      } catch (err) {
        UI.toast(err.message, "error");
      } finally {
        setLoading(btn, false);
      }
    });
  }
});
