document.addEventListener("DOMContentLoaded", () => {
  const cfg = typeof STORE_CONFIG !== "undefined" ? STORE_CONFIG : {};
  let sypRate = Number(cfg.SYP_RATE) || 15800;
  const remoteConfigUrl = (cfg.REMOTE_CONFIG_URL || "").trim();
  const minAmount = Number(cfg.MIN_AMOUNT_USDT) || 10;
  const defaultFeePer100 = Number(cfg.FEE_PER_100_USDT) || 4;
  const buyTrc20FeePer100 = Number(cfg.BUY_TRC20_FEE_PER_100_USDT) || 5;
  const buyBep20FeePer100 = Number(cfg.BUY_BEP20_FEE_PER_100_USDT) || 4;
  const sellFeePer100 = Number(cfg.SELL_FEE_PER_100_USDT) || 4;
  const shamcashBuyAddr = cfg.SHAMCASH_BUY_ADDRESS || "c7ccd9aae4cbcf377d2ec51cc14681c3";
  const shamcashBuyName = cfg.SHAMCASH_BUY_NAME || "محمد امين احمد النصيرات";
  const wallets = cfg.WALLETS || {
    TRC20: "TQKKGjNJqskAHKQys9NVLvHJcTfpVdWLBv",
    BEP20: "0x0f838bb87d06e3e00973dc2a9c54e497aa3a0ae8"
  };
  const botToken = (cfg.TELEGRAM_BOT_TOKEN || "").trim();
  const chatId = (cfg.TELEGRAM_CHAT_ID || "").trim();
  const gasWebhookUrl = (cfg.GAS_WEBHOOK_URL || "").trim();

  let mode = "buy";

  const rateBadge = document.getElementById("rateBadge");
  const buyBtn = document.getElementById("buyModeBtn");
  const sellBtn = document.getElementById("sellModeBtn");
  const amountInput = document.getElementById("amountUsdt");
  const networkSelect = document.getElementById("networkSelect");
  const buyFields = document.getElementById("buyFields");
  const sellFields = document.getElementById("sellFields");
  const buyerWalletLabel = document.getElementById("buyerWalletLabel");
  const buyerWalletInput = document.getElementById("buyerWallet");
  const buyerWalletError = document.getElementById("buyerWalletError");
  const buyerQrLabel = document.getElementById("buyerQrLabel");
  const buyerWalletQrInput = document.getElementById("buyerWalletQr");
  const buyerQrPreviewBox = document.getElementById("buyerQrPreviewBox");
  const buyerQrPreviewImg = document.getElementById("buyerQrPreviewImg");
  const buyerWhatsappInput = document.getElementById("buyerWhatsapp");
  const buyReceiptInput = document.getElementById("buyReceipt");
  const buyPreviewBox = document.getElementById("buyPreviewBox");
  const buyPreviewImg = document.getElementById("buyPreviewImg");

  const payoutMethodSelect = document.getElementById("payoutMethod");
  const wishFields = document.getElementById("wishFields");
  const wishPhoneInput = document.getElementById("wishPhone");
  const wishAccountNameInput = document.getElementById("wishAccountName");
  const shamcashFields = document.getElementById("shamcashFields");
  const shamcashCurrencySelect = document.getElementById("shamcashCurrency");
  const shamcashAddressInput = document.getElementById("shamcashAddress");
  const shamcashFullNameInput = document.getElementById("shamcashFullName");
  const sellerWhatsappInput = document.getElementById("sellerWhatsapp");
  const sellReceiptInput = document.getElementById("sellReceipt");
  const sellPreviewBox = document.getElementById("sellPreviewBox");
  const sellPreviewImg = document.getElementById("sellPreviewImg");

  const walletBoxTitle = document.getElementById("walletBoxTitle");
  const walletAddrEl = document.getElementById("walletAddress");
  const buyNameEl = document.getElementById("shamcashAccountNameDisplay");
  const qrBoxEl = document.getElementById("shamcashQrBox");
  const qrImgEl = document.getElementById("shamcashQrImg");
  const copyWalletBtn = document.getElementById("copyWalletBtn");
  const feeAmountEl = document.getElementById("feeAmount");
  const totalLabelEl = document.getElementById("totalLabel");
  const totalPayableEl = document.getElementById("totalPayable");
  const payoutSummaryEl = document.getElementById("payoutSummary");
  const currencyRuleNoteEl = document.getElementById("currencyRuleNote");
  const orderForm = document.getElementById("orderForm");
  const statusMsg = document.getElementById("statusMsg");
  const historyListEl = document.getElementById("historyList");

  const openSupportChatBtn = document.getElementById("openSupportChatBtn");
  const closeSupportChatBtn = document.getElementById("closeSupportChatBtn");
  const supportChatModal = document.getElementById("supportChatModal");
  const supportSessionLabel = document.getElementById("supportSessionLabel");
  const supportChatMessages = document.getElementById("supportChatMessages");
  const supportChatForm = document.getElementById("supportChatForm");
  const supportChatInput = document.getElementById("supportChatInput");
  const supportChatImage = document.getElementById("supportChatImage");
  const supportAttachBtn = document.getElementById("supportAttachBtn");
  const supportImagePreview = document.getElementById("supportImagePreview");

  function formatCleanUsdNumber(val) {
    const num = Number(val) || 0;
    return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, "");
  }

  function getActiveFeePer100() {
    const net = networkSelect ? networkSelect.value : "TRC20";
    if (mode === "buy") {
      return net === "TRC20" ? buyTrc20FeePer100 : buyBep20FeePer100;
    }
    return sellFeePer100;
  }

  function syncFeeLabels() {
    const activeFee = getActiveFeePer100();
    const calcBox = document.querySelector(".calc-box");
    const firstRowSpan = calcBox?.querySelector(".calc-row:first-child span:first-child");
    if (firstRowSpan) {
      firstRowSpan.textContent = `العمولة ($${activeFee} لكل جزء من $100):`;
    }
  }

  function getSupportSessionId() {
    let sid = localStorage.getItem("usdt_store_support_session");
    if (!sid) {
      sid = "SUP-" + Math.floor(1000 + Math.random() * 9000);
      localStorage.setItem("usdt_store_support_session", sid);
    }
    return sid;
  }

  const supportSessionId = getSupportSessionId();
  if (supportSessionLabel) {
    supportSessionLabel.textContent = `رقم الجلسة: ${supportSessionId}`;
  }

  function showStatus(type, text) {
    if (!statusMsg) return;
    statusMsg.className = `status-msg ${type}`;
    statusMsg.textContent = text;
    statusMsg.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function syncRequiredAttributes() {
    const isBuy = mode === "buy";
    const isSell = mode === "sell";
    const isWish = isSell && payoutMethodSelect?.value === "wish";
    const isSellShamcash = isSell && !isWish;

    if (buyerWalletInput) buyerWalletInput.required = isBuy;
    if (buyerWalletQrInput) buyerWalletQrInput.required = isBuy;
    if (buyerWhatsappInput) buyerWhatsappInput.required = isBuy;
    if (buyReceiptInput) buyReceiptInput.required = isBuy;

    if (payoutMethodSelect) payoutMethodSelect.required = isSell;
    if (shamcashCurrencySelect) shamcashCurrencySelect.required = isSellShamcash;
    if (shamcashAddressInput) shamcashAddressInput.required = isSellShamcash;
    if (shamcashFullNameInput) shamcashFullNameInput.required = isSellShamcash;
    if (wishPhoneInput) wishPhoneInput.required = isWish;
    if (wishAccountNameInput) wishAccountNameInput.required = isWish;
    if (sellerWhatsappInput) sellerWhatsappInput.required = isSell;
    if (sellReceiptInput) sellReceiptInput.required = isSell;
  }

  function refreshWalletValidationUI() {
    buyerWalletInput?.classList.remove("input-invalid");
    if (buyerWalletError) {
      buyerWalletError.textContent = "";
      buyerWalletError.classList.add("hidden");
    }
    return true;
  }

  function getChatHistory() {
    return JSON.parse(localStorage.getItem("usdt_store_support_msgs") || "[]");
  }

  function saveChatHistory(list) {
    try {
      localStorage.setItem("usdt_store_support_msgs", JSON.stringify(list.slice(-40)));
    } catch {
      const textOnly = list.slice(-25).map(({ imageData, ...rest }) => rest);
      localStorage.setItem("usdt_store_support_msgs", JSON.stringify(textOnly));
    }
  }

  function renderChatMessages() {
    if (!supportChatMessages) return;
    const msgs = getChatHistory();
    if (!msgs.length) {
      supportChatMessages.innerHTML =
        `<div class="msg-bubble msg-admin">أهلاً بك في الدعم الفني لمتجر USDT STORE. اكتب رسالتك أو أرفق صورة وسنرد عليك هنا مباشرة.<span class="msg-time">الآن</span></div>`;
      return;
    }
    supportChatMessages.innerHTML = msgs
      .map((m) => {
        const imgHtml = m.imageData
          ? `<img src="${m.imageData}" alt="صورة مرفقة" class="msg-img" />`
          : "";
        return `
          <div class="msg-bubble ${m.sender === "user" ? "msg-user" : "msg-admin"}">
            ${imgHtml}
            ${m.text ? `<span>${m.text}</span>` : ""}
            <span class="msg-time">${m.time}</span>
          </div>
        `;
      })
      .join("");
    supportChatMessages.scrollTop = supportChatMessages.scrollHeight;
  }

  function fileToDataUrl(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = () => resolve("");
      reader.readAsDataURL(file);
    });
  }

  supportAttachBtn?.addEventListener("click", () => {
    supportChatImage?.click();
  });

  supportChatImage?.addEventListener("change", () => {
    const file = supportChatImage.files?.[0];
    if (!supportImagePreview) return;
    if (file) {
      supportImagePreview.textContent = `صورة مرفقة: ${file.name}`;
      supportImagePreview.classList.remove("hidden");
    } else {
      supportImagePreview.textContent = "";
      supportImagePreview.classList.add("hidden");
    }
  });

  openSupportChatBtn?.addEventListener("click", () => {
    supportChatModal?.classList.remove("hidden");
    if (openSupportChatBtn) {
      openSupportChatBtn.textContent = "💬 الدعم الفني المباشر";
    }
    renderChatMessages();
    syncFromBot();
  });

  closeSupportChatBtn?.addEventListener("click", () => {
    supportChatModal?.classList.add("hidden");
  });

  supportChatModal?.addEventListener("click", (e) => {
    if (e.target === supportChatModal) {
      supportChatModal.classList.add("hidden");
    }
  });

  supportChatForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = supportChatInput?.value.trim() || "";
    const photoFile = supportChatImage?.files?.[0] || null;
    if ((!text && !photoFile) || !botToken || !chatId) return;

    const timeStr = new Date().toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" });
    const imageData = photoFile ? await fileToDataUrl(photoFile) : "";
    const msgs = getChatHistory();
    msgs.push({
      uid: "local-" + Date.now(),
      sender: "user",
      text: text || (photoFile ? "صورة مرفقة" : ""),
      imageData,
      time: timeStr
    });
    saveChatHistory(msgs);
    renderChatMessages();

    if (supportChatInput) supportChatInput.value = "";
    if (supportChatImage) supportChatImage.value = "";
    supportImagePreview?.classList.add("hidden");
    if (supportImagePreview) supportImagePreview.textContent = "";

    const telegramText =
      `💬 <b>رسالة دعم فني [${supportSessionId}]</b>\n` +
      `${text || "إرفاق صورة من العميل"}\n\n` +
      `↩️ <i>للرد على هذا العميل: اسحب هذه الرسالة لليسار (Reply) واكتب ردك.</i>`;

    try {
      if (photoFile) {
        const formData = new FormData();
        formData.append("chat_id", chatId);
        formData.append("caption", telegramText);
        formData.append("parse_mode", "HTML");
        formData.append("photo", photoFile);
        await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
          method: "POST",
          body: formData
        });
      } else {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: telegramText,
            parse_mode: "HTML"
          })
        });
      }
    } catch {
      // تجاهل أخطاء الشبكة المؤقتة
    }
  });

  function renderRateBadge() {
    if (rateBadge) {
      rateBadge.textContent = `سعر الصرف اليوم: 1$ = ${sypRate.toLocaleString("en-US")} ل.س | الحد الأدنى: ${minAmount}$`;
    }
  }

  function parseRemoteSypRate(rawText) {
    const match = rawText.match(/\bSYP_RATE\s*:\s*([0-9]+(?:\.[0-9]+)?)/);
    if (!match) return null;
    const parsed = Number(match[1]);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  async function refreshRateFromGitHub() {
    if (!remoteConfigUrl) return;
    try {
      const sep = remoteConfigUrl.includes("?") ? "&" : "?";
      const res = await fetch(`${remoteConfigUrl}${sep}t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const rawText = await res.text();
      const nextRate = parseRemoteSypRate(rawText);
      if (nextRate && nextRate !== sypRate) {
        sypRate = nextRate;
        renderRateBadge();
        updateCalculations();
      }
    } catch {
      // يبقي على السعر المحلي عند انقطاع الشبكة
    }
  }

  if (amountInput) {
    amountInput.min = String(minAmount);
    amountInput.placeholder = `الحد الأدنى ${minAmount} دولار (USDT)`;
  }

  function calcFee(usdt) {
    if (!usdt || usdt <= 0) return 0;
    const activeFee = getActiveFeePer100();
    return Math.ceil(usdt / 100) * activeFee;
  }

  function updateWalletAndLabels() {
    const net = networkSelect ? networkSelect.value : "TRC20";

    if (buyerWalletLabel) {
      buyerWalletLabel.textContent =
        net === "TRC20"
          ? "يرجى ادخال عنوان محفظتك TRC20"
          : "يرجى ادخال عنوان محفظتك BEP20";
    }
    if (buyerWalletInput) {
      buyerWalletInput.placeholder =
        net === "TRC20"
          ? "أدخل عنوان محفظتك TRC20"
          : "أدخل عنوان محفظتك BEP20";
    }
    if (buyerQrLabel) {
      buyerQrLabel.textContent =
        net === "TRC20"
          ? "صورة باركود محفظة USDT TRC20 (لتجنب أخطاء النسخ واللصق)"
          : "صورة باركود محفظة USDT BEP20 (لتجنب أخطاء النسخ واللصق)";
    }

    refreshWalletValidationUI();
    syncFeeLabels();

    if (copyWalletBtn) {
      copyWalletBtn.classList.remove("hidden");
    }

    if (mode === "buy") {
      if (walletBoxTitle) {
        walletBoxTitle.textContent = "ارسل المبلغ المطلوب بدقة الى عنوان شام كاش هذا";
      }
      if (walletAddrEl) {
        walletAddrEl.textContent = shamcashBuyAddr;
      }
      if (buyNameEl) {
        buyNameEl.textContent = `اسم الحساب: ${shamcashBuyName}`;
        buyNameEl.classList.remove("hidden");
      }
      if (qrBoxEl && qrImgEl) {
        qrImgEl.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(shamcashBuyAddr)}`;
        qrBoxEl.classList.remove("hidden");
      }
    } else {
      if (buyNameEl) {
        buyNameEl.textContent = "";
        buyNameEl.classList.add("hidden");
      }
      if (qrBoxEl) {
        qrBoxEl.classList.add("hidden");
      }
      if (net === "TRC20") {
        if (walletBoxTitle) {
          walletBoxTitle.textContent = "يرجى ارسال USDT TRC20 الى عنوان محفظة المتجر التالية";
        }
        if (walletAddrEl) {
          walletAddrEl.textContent = wallets.TRC20;
        }
      } else {
        if (walletBoxTitle) {
          walletBoxTitle.textContent = "يرجى ارسال USDT BEP20 الى عنوان محفظة المتجر التالية";
        }
        if (walletAddrEl) {
          walletAddrEl.textContent = wallets.BEP20;
        }
      }
    }
  }

  function updateCalculations() {
    syncFeeLabels();
    const amount = parseFloat(amountInput?.value) || 0;
    const fee = calcFee(amount);

    if (feeAmountEl) {
      feeAmountEl.textContent = `$${fee.toFixed(2)} USDT`;
    }

    if (mode === "buy") {
      const totalUsd = amount > 0 ? amount + fee : 0;
      if (totalLabelEl) {
        totalLabelEl.textContent = "المبلغ المطلوب دفعه (بالدولار فقط):";
      }
      if (totalPayableEl) {
        totalPayableEl.textContent = `$${totalUsd.toFixed(2)} USD`;
      }
      if (payoutSummaryEl) {
        payoutSummaryEl.textContent = `ستستلم: ${amount.toFixed(2)} USDT`;
      }
      if (currencyRuleNoteEl) {
        currencyRuleNoteEl.textContent = "تنبيه: في حال الشراء يجب دفع شام كاش دولار حصراً وليس ليرة سورية.";
      }
    } else {
      const netUsdt = Math.max(0, amount - fee);
      const isWish = payoutMethodSelect?.value === "wish";

      if (isWish) {
        const usdPayout = amount > 0 ? netUsdt : 0;
        const cleanUsd = formatCleanUsdNumber(usdPayout);
        if (totalLabelEl) {
          totalLabelEl.textContent = `المستحق للعميل (ويش موني $${cleanUsd}):`;
        }
        if (totalPayableEl) {
          totalPayableEl.textContent = `$${usdPayout.toFixed(2)} USD`;
        }
        if (payoutSummaryEl) {
          payoutSummaryEl.textContent = `ستستلم على ويش موني: $${usdPayout.toFixed(2)} USD`;
        }
        if (currencyRuleNoteEl) {
          currencyRuleNoteEl.textContent = "تنبيه: في حال اختيار ويش موني يتم الاستلام بالدولار الأمريكي (USD)، يرجى إدخال رقم الهاتف والاسم الكامل بدقة.";
        }
      } else {
        const selectedCurrency = shamcashCurrencySelect?.value === "USD" ? "USD" : "SYP";
        if (selectedCurrency === "USD") {
          const usdPayout = amount > 0 ? netUsdt : 0;
          const cleanUsd = formatCleanUsdNumber(usdPayout);
          if (totalLabelEl) {
            totalLabelEl.textContent = `المستحق للعميل (شام كاش $${cleanUsd}):`;
          }
          if (totalPayableEl) {
            totalPayableEl.textContent = `$${usdPayout.toFixed(2)} USD`;
          }
          if (payoutSummaryEl) {
            payoutSummaryEl.textContent = `ستستلم على شام كاش: $${usdPayout.toFixed(2)} USD`;
          }
          if (currencyRuleNoteEl) {
            currencyRuleNoteEl.textContent = "تم اختيار عملة الدفع: الدولار الأمريكي (USD) عبر شام كاش.";
          }
        } else {
          const sypTotal = Math.round(netUsdt * sypRate);
          if (totalLabelEl) {
            totalLabelEl.textContent = "المستحق للعميل (شام كاش بالليرة السورية):";
          }
          if (totalPayableEl) {
            totalPayableEl.textContent = `${sypTotal.toLocaleString("en-US")} ل.س`;
          }
          if (payoutSummaryEl) {
            payoutSummaryEl.textContent = `ستستلم على شام كاش: ${sypTotal.toLocaleString("en-US")} ل.س`;
          }
          if (currencyRuleNoteEl) {
            currencyRuleNoteEl.textContent = "تم اختيار عملة الدفع: الليرة السورية (SYP) عبر شام كاش.";
          }
        }
      }
    }
  }

  function updatePayoutFields() {
    const method = payoutMethodSelect?.value === "wish" ? "wish" : "shamcash";
    if (payoutMethodSelect) {
      payoutMethodSelect.value = method;
    }
    if (method === "wish") {
      shamcashFields?.classList.add("hidden");
      wishFields?.classList.remove("hidden");
    } else {
      wishFields?.classList.add("hidden");
      shamcashFields?.classList.remove("hidden");
    }
    syncRequiredAttributes();
    updateCalculations();
  }

  function setMode(newMode) {
    mode = newMode === "sell" ? "sell" : "buy";
    buyBtn?.classList.toggle("active", mode === "buy");
    sellBtn?.classList.toggle("active", mode === "sell");
    buyFields?.classList.toggle("hidden", mode !== "buy");
    sellFields?.classList.toggle("hidden", mode !== "sell");
    updateWalletAndLabels();
    updatePayoutFields();
    syncRequiredAttributes();
    updateCalculations();
  }

  function bindImagePreview(fileInput, previewBox, previewImg) {
    if (!fileInput || !previewBox || !previewImg) return;
    const renderPreview = () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) {
        previewBox.classList.add("hidden");
        previewImg.removeAttribute("src");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          previewImg.src = reader.result;
          previewBox.classList.remove("hidden");
        }
      };
      reader.readAsDataURL(file);
    };
    fileInput.addEventListener("change", renderPreview);
    fileInput.addEventListener("input", renderPreview);
  }

  function getSavedTransactions() {
    return JSON.parse(localStorage.getItem("usdt_store_transactions") || "[]");
  }

  function setSavedTransactions(list) {
    localStorage.setItem("usdt_store_transactions", JSON.stringify(list.slice(0, 30)));
  }

  function renderTransactionHistory() {
    if (!historyListEl) return;
    const saved = getSavedTransactions();
    if (!saved.length) {
      historyListEl.innerHTML = "<p style='color:var(--muted);font-size:0.9rem;'>لا توجد معاملات مسجلة بعد.</p>";
      return;
    }

    historyListEl.innerHTML = saved
      .map((o) => {
        let statusHtml = `<span class="badge-pending">قيد المراجعة</span>`;
        if (o.status === "done") {
          statusHtml = `<span class="badge-done">تم اتمام المعاملة بنجاح</span>`;
        } else if (o.status === "rejected") {
          statusHtml = `<span class="badge-rejected">تم الرفض</span>`;
        }

        const reasonHtml =
          o.status === "rejected" && o.rejectReason
            ? `<div class="reject-reason-box">سبب الرفض: ${o.rejectReason}</div>`
            : "";

        return `
          <div class="order-item">
            <div class="order-top">
              <strong>#${o.id} — ${o.typeLabel} | ${o.amount} USDT</strong>
              ${statusHtml}
            </div>
            <div>${o.summary}</div>
            ${reasonHtml}
            <small style="color:var(--muted);">${o.time}</small>
          </div>
        `;
      })
      .join("");
  }

  function extractRejectReasonFromText(text, orderId) {
    if (!text) return "";
    const trimmed = text.trim();
    const orderPattern = new RegExp(`(?:رفض|سبب الرفض|سبب)\\s*[:\\-]?\\s*${orderId}\\s*[:\\-]?\\s*(.+)`, "i");
    const m1 = trimmed.match(orderPattern);
    if (m1 && m1[1]) return m1[1].trim();

    const m2 = trimmed.match(/^(?:سبب الرفض|السبب|رفض)\s*[:\-]\s*(.+)$/i);
    if (m2 && m2[1]) return m2[1].trim();

    return "";
  }

  async function syncFromBot() {
    const saved = getSavedTransactions();

    try {
      let completedIds = [];
      let rejectedMap = new Map();

      if (gasWebhookUrl) {
        const res = await fetch(`${gasWebhookUrl}?action=completed_orders`);
        const data = await res.json();
        if (Array.isArray(data.completed)) {
          completedIds = data.completed;
        }
        if (Array.isArray(data.rejected)) {
          for (const item of data.rejected) {
            if (item?.id) {
              rejectedMap.set(String(item.id).trim(), String(item.reason || "يرجى مراجعة البيانات المرسلة").trim());
            }
          }
        }
      } else if (botToken) {
        const res = await fetch(`https://api.telegram.org/bot${botToken}/getUpdates`);
        const data = await res.json();
        if (data.ok && Array.isArray(data.result)) {
          const chatMsgs = getChatHistory();
          let chatChanged = false;

          for (const upd of data.result) {
            const cbData = upd.callback_query?.data || "";
            if (cbData.startsWith("complete:")) {
              completedIds.push(cbData.replace("complete:", "").trim());
            } else if (cbData.startsWith("reject:")) {
              const rejId = cbData.replace("reject:", "").trim();
              if (rejId && !rejectedMap.has(rejId)) {
                rejectedMap.set(rejId, "يرجى التأكد من صحة البيانات أو المبلغ المحوّل.");
              }
            }

            const msg = upd.message;
            const incomingText = (msg?.text || msg?.caption || "").trim();

            if (msg && String(msg.chat?.id) === String(chatId) && incomingText) {
              const repliedText = msg.reply_to_message?.text || msg.reply_to_message?.caption || "";
              const matchedOrder = saved.find((s) => repliedText.includes(s.id));
              if (matchedOrder) {
                const cleanReason = incomingText.replace(/^(?:سبب الرفض|السبب|رفض)\s*[:\-]?\s*/i, "").trim();
                if (cleanReason) {
                  rejectedMap.set(matchedOrder.id, cleanReason);
                }
              } else {
                for (const s of saved) {
                  const parsedReason = extractRejectReasonFromText(incomingText, s.id);
                  if (parsedReason) {
                    rejectedMap.set(s.id, parsedReason);
                  }
                }
              }
            }

            if (msg && String(msg.chat?.id) === String(chatId) && (incomingText || Array.isArray(msg.photo))) {
              const repliedText =
                msg.reply_to_message?.text || msg.reply_to_message?.caption || "";
              const isForThisSession =
                repliedText.includes(`[${supportSessionId}]`) ||
                incomingText.startsWith(`${supportSessionId}:`);

              if (isForThisSession) {
                const uid = `tg-${msg.message_id}`;
                if (!chatMsgs.some((m) => m.uid === uid)) {
                  const cleanReply = incomingText.replace(`${supportSessionId}:`, "").trim();
                  const replyTime = new Date((msg.date || Date.now() / 1000) * 1000).toLocaleTimeString("ar-SY", {
                    hour: "2-digit",
                    minute: "2-digit"
                  });

                  let adminImgUrl = "";
                  if (Array.isArray(msg.photo) && msg.photo.length > 0) {
                    const bestPhoto = msg.photo[msg.photo.length - 1];
                    try {
                      const fileRes = await fetch(
                        `https://api.telegram.org/bot${botToken}/getFile?file_id=${encodeURIComponent(bestPhoto.file_id)}`
                      );
                      const fileData = await fileRes.json();
                      if (fileData.ok && fileData.result?.file_path) {
                        adminImgUrl = `https://api.telegram.org/file/bot${botToken}/${fileData.result.file_path}`;
                      }
                    } catch {
                      // تجاهل خطأ جلب رابط الصورة المؤقت
                    }
                  }

                  chatMsgs.push({
                    uid,
                    sender: "admin",
                    text: cleanReply || (adminImgUrl ? "صورة من الدعم الفني" : ""),
                    imageData: adminImgUrl,
                    time: replyTime
                  });
                  chatChanged = true;
                }
              }
            }
          }

          if (chatChanged) {
            saveChatHistory(chatMsgs);
            renderChatMessages();
            if (openSupportChatBtn && supportChatModal?.classList.contains("hidden")) {
              openSupportChatBtn.textContent = "💬 لديك رد جديد من الدعم الفني!";
            }
          }
        }
      }

      if (completedIds.length || rejectedMap.size) {
        let changed = false;
        const updated = saved.map((item) => {
          if (completedIds.includes(item.id) && item.status !== "done") {
            changed = true;
            return { ...item, status: "done", rejectReason: "" };
          }
          if (rejectedMap.has(item.id)) {
            const nextReason = rejectedMap.get(item.id);
            if (item.status !== "rejected" || item.rejectReason !== nextReason) {
              changed = true;
              return { ...item, status: "rejected", rejectReason: nextReason };
            }
          }
          return item;
        });
        if (changed) {
          setSavedTransactions(updated);
          renderTransactionHistory();
        }
      }
    } catch {
      // تجاهل أخطاء المزامنة الخلفية بهدوء
    }
  }

  async function sendPhotoToTelegram(photoFile, captionText, replyMarkupObj) {
    const formData = new FormData();
    formData.append("chat_id", chatId);
    formData.append("caption", captionText);
    formData.append("parse_mode", "HTML");
    if (replyMarkupObj) {
      formData.append("reply_markup", JSON.stringify(replyMarkupObj));
    }
    formData.append("photo", photoFile);

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
      method: "POST",
      body: formData
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.description || "فشل إرسال الصورة إلى تيليغرام");
  }

  async function sendTelegramNotification(messageText, primaryPhotoFile, extraPhotoFile, orderId, quickCopyText) {
    if (!botToken || !chatId) {
      throw new Error("إعدادات بوت تيليغرام غير مكتملة في config.js");
    }

    const fullMessage =
      `${messageText}\n\n` +
      `📋 نسخ سريع لرقم الطلب وبيانات العميل:\n` +
      `<code>${quickCopyText}</code>\n\n` +
      `💡 <i>لإضافة سبب رفض مخصص للعميل: قم بالرد (Reply) على هذه الرسالة واكتب: سبب الرفض: نص السبب</i>`;

    const replyMarkupObj = {
      inline_keyboard: [
        [
          {
            text: "✅ اتمام المعاملة",
            callback_data: `complete:${orderId}`
          },
          {
            text: "❌ رفض المعاملة",
            callback_data: `reject:${orderId}`
          }
        ]
      ]
    };

    if (primaryPhotoFile) {
      await sendPhotoToTelegram(primaryPhotoFile, fullMessage, replyMarkupObj);
      if (extraPhotoFile) {
        await sendPhotoToTelegram(
          extraPhotoFile,
          `📷 باركود محفظة العميل للطلب <b>${orderId}</b>`,
          null
        );
      }
      return;
    }

    if (extraPhotoFile) {
      await sendPhotoToTelegram(extraPhotoFile, fullMessage, replyMarkupObj);
      return;
    }

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: fullMessage,
        parse_mode: "HTML",
        reply_markup: replyMarkupObj
      })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.description || "فشل إرسال الرسالة إلى تيليغرام");
  }

  buyBtn?.addEventListener("click", () => setMode("buy"));
  sellBtn?.addEventListener("click", () => setMode("sell"));
  amountInput?.addEventListener("input", updateCalculations);
  buyerWalletInput?.addEventListener("input", refreshWalletValidationUI);
  buyerWalletInput?.addEventListener("paste", () => {
    setTimeout(refreshWalletValidationUI, 0);
  });
  networkSelect?.addEventListener("change", () => {
    updateWalletAndLabels();
    updateCalculations();
  });
  payoutMethodSelect?.addEventListener("change", updatePayoutFields);
  payoutMethodSelect?.addEventListener("input", updatePayoutFields);
  shamcashCurrencySelect?.addEventListener("change", updateCalculations);
  shamcashCurrencySelect?.addEventListener("input", updateCalculations);

  bindImagePreview(buyerWalletQrInput, buyerQrPreviewBox, buyerQrPreviewImg);
  bindImagePreview(buyReceiptInput, buyPreviewBox, buyPreviewImg);
  bindImagePreview(sellReceiptInput, sellPreviewBox, sellPreviewImg);

  copyWalletBtn?.addEventListener("click", async () => {
    const addr = walletAddrEl?.textContent || "";
    if (!addr) return;
    try {
      await navigator.clipboard.writeText(addr);
      showStatus("ok", "تم نسخ العنوان بنجاح.");
    } catch {
      showStatus("err", "تعذر النسخ تلقائياً، انسخ العنوان يدوياً.");
    }
  });

  orderForm?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const amount = parseFloat(amountInput?.value) || 0;
    if (isNaN(amount) || amount < minAmount) {
      showStatus("err", `تنبيه: الحد الأدنى للشراء والبيع هو ${minAmount} دولار (USDT). يرجى إدخال مبلغ ${minAmount}$ أو أكثر.`);
      return;
    }

    const network = networkSelect?.value || "";
    if (!network) {
      showStatus("err", "يرجى اختيار الشبكة (TRC20 أو BEP20).");
      return;
    }

    const fee = calcFee(amount);
    const orderId = "ORD-" + Math.floor(100000 + Math.random() * 900000);
    const timeStr = new Date().toLocaleString("ar-SY");

    let detailsText = "";
    let summaryText = "";
    let quickCopyText = "";
    let primaryReceiptFile = null;
    let extraQrFile = null;

    if (mode === "buy") {
      const destWallet = buyerWalletInput?.value.trim() || "";
      extraQrFile = buyerWalletQrInput?.files?.[0] || null;
      const whatsappContact = buyerWhatsappInput?.value.trim() || "";
      primaryReceiptFile = buyReceiptInput?.files?.[0] || null;

      if (!destWallet) {
        showStatus("err", network === "TRC20" ? "يرجى ادخال عنوان محفظتك TRC20" : "يرجى ادخال عنوان محفظتك BEP20");
        return;
      }
      if (!extraQrFile) {
        showStatus(
          "err",
          network === "TRC20"
            ? "يرجى إرفاق صورة باركود محفظة USDT TRC20."
            : "يرجى إرفاق صورة باركود محفظة USDT BEP20."
        );
        return;
      }
      if (!whatsappContact) {
        showStatus("err", "يرجى إدخال رقم واتساب للتواصل عند الضرورة.");
        return;
      }
      if (!primaryReceiptFile) {
        showStatus("err", "يرجى ادخال صورة ايصال دفع شام كاش");
        return;
      }

      const totalUsd = amount + fee;
      summaryText = `الدفع: $${totalUsd.toFixed(2)} USD (شام كاش دولار حصراً)`;
      quickCopyText = `الطلب: ${orderId} | المبلغ: ${amount.toFixed(2)} USDT | الدفع: $${totalUsd.toFixed(2)} USD | الشبكة: ${network} | المحفظة: ${destWallet} | واتساب: ${whatsappContact}`;
      detailsText =
        `🟢 طلب شراء USDT جديد (شام كاش دولار حصراً)\n` +
        `رقم الطلب: ${orderId}\n` +
        `الكمية المطلوبة: ${amount.toFixed(2)} USDT\n` +
        `العمولة: $${fee.toFixed(2)} USDT\n` +
        `المبلغ المطلوب دفعه: $${totalUsd.toFixed(2)} USD (شام كاش دولار حصراً)\n` +
        `عنوان شام كاش المحوّل إليه: ${shamcashBuyAddr}\n` +
        `اسم حساب شام كاش: ${shamcashBuyName}\n` +
        `الشبكة: ${network}\n` +
        `عنوان محفظة العميل (${network}): ${destWallet}\n` +
        `باركود محفظة العميل (${network}): مرفق\n` +
        `رقم واتساب للتواصل: ${whatsappContact}\n` +
        `الوقت: ${timeStr}`;
    } else {
      const payoutMethod = payoutMethodSelect?.value || "";
      const netUsdt = Math.max(0, amount - fee);
      const whatsappContact = sellerWhatsappInput?.value.trim() || "";
      primaryReceiptFile = sellReceiptInput?.files?.[0] || null;
      const storeWalletAddr = network === "TRC20" ? wallets.TRC20 : wallets.BEP20;

      if (!payoutMethod) {
        showStatus("err", "يرجى اختيار طريقة استلام المبلغ.");
        return;
      }

      if (payoutMethod === "wish") {
        const wishPhone = wishPhoneInput?.value.trim() || "";
        const wishAccountName = wishAccountNameInput?.value.trim() || "";

        if (!wishPhone) {
          showStatus("err", "يرجى ادخال رقم هاتف ويش موني");
          return;
        }
        if (!wishAccountName) {
          showStatus("err", "يرجى ادخال اسم حساب ويش موني الكامل");
          return;
        }
        if (!whatsappContact) {
          showStatus("err", "يرجى إدخال رقم واتساب للتواصل عند الضرورة.");
          return;
        }
        if (!primaryReceiptFile) {
          showStatus("err", "يرجى إرفاق صورة إيصال تحويل USDT.");
          return;
        }

        const usdPayout = netUsdt;
        summaryText = `استلام عبر ويش موني: $${usdPayout.toFixed(2)} USD`;
        quickCopyText = `الطلب: ${orderId} | المبلغ: ${amount.toFixed(2)} USDT | المستحق: $${usdPayout.toFixed(2)} USD | ويش موني: ${wishPhone} | الاسم: ${wishAccountName} | واتساب: ${whatsappContact}`;
        detailsText =
          `🟡 طلب بيع USDT جديد (استلام عبر ويش موني بالدولار)\n` +
          `رقم الطلب: ${orderId}\n` +
          `الكمية المباعة: ${amount.toFixed(2)} USDT\n` +
          `العمولة: $${fee.toFixed(2)} USDT\n` +
          `المستحق للعميل: $${usdPayout.toFixed(2)} USD\n` +
          `طريقة الاستلام: ويش موني (Wish Money - USD)\n` +
          `رقم هاتف ويش موني: ${wishPhone}\n` +
          `اسم حساب ويش موني الكامل: ${wishAccountName}\n` +
          `الشبكة المرسلة: ${network}\n` +
          `عنوان محفظة المتجر: ${storeWalletAddr}\n` +
          `رقم واتساب للتواصل: ${whatsappContact}\n` +
          `الوقت: ${timeStr}`;
      } else {
        const shamCurrency = shamcashCurrencySelect?.value === "USD" ? "USD" : "SYP";
        const shamAddress = shamcashAddressInput?.value.trim() || "";
        const shamFullName = shamcashFullNameInput?.value.trim() || "";

        if (!shamAddress) {
          showStatus("err", "يرجى ادخال عنوان شام كاش الخاص بك");
          return;
        }
        if (!shamFullName) {
          showStatus("err", "يرجى ادخال اسم حساب شام كاش الكامل");
          return;
        }
        if (!whatsappContact) {
          showStatus("err", "يرجى إدخال رقم واتساب للتواصل عند الضرورة.");
          return;
        }
        if (!primaryReceiptFile) {
          showStatus("err", "يرجى إرفاق صورة إيصال تحويل USDT.");
          return;
        }

        if (shamCurrency === "USD") {
          const usdPayout = netUsdt;
          summaryText = `استلام عبر شام كاش: $${usdPayout.toFixed(2)} USD`;
          quickCopyText = `الطلب: ${orderId} | المبلغ: ${amount.toFixed(2)} USDT | المستحق: $${usdPayout.toFixed(2)} USD | شام كاش: ${shamAddress} | الاسم: ${shamFullName} | واتساب: ${whatsappContact}`;
          detailsText =
            `🟡 طلب بيع USDT جديد (شام كاش - دولار أمريكي USD)\n` +
            `رقم الطلب: ${orderId}\n` +
            `الكمية المباعة: ${amount.toFixed(2)} USDT\n` +
            `العمولة: $${fee.toFixed(2)} USDT\n` +
            `عملة الدفع: الدولار الأمريكي (USD)\n` +
            `المستحق للعميل: $${usdPayout.toFixed(2)} USD\n` +
            `عنوان شام كاش الخاص بالعميل: ${shamAddress}\n` +
            `اسم حساب شام كاش الكامل: ${shamFullName}\n` +
            `الشبكة المرسلة: ${network}\n` +
            `عنوان محفظة المتجر: ${storeWalletAddr}\n` +
            `رقم واتساب للتواصل: ${whatsappContact}\n` +
            `الوقت: ${timeStr}`;
        } else {
          const sypTotal = Math.round(netUsdt * sypRate);
          summaryText = `استلام عبر شام كاش: ${sypTotal.toLocaleString("en-US")} ل.س`;
          quickCopyText = `الطلب: ${orderId} | المبلغ: ${amount.toFixed(2)} USDT | المستحق: ${sypTotal.toLocaleString("en-US")} ل.س | شام كاش: ${shamAddress} | الاسم: ${shamFullName} | واتساب: ${whatsappContact}`;
          detailsText =
            `🟡 طلب بيع USDT جديد (شام كاش - ليرة سورية SYP)\n` +
            `رقم الطلب: ${orderId}\n` +
            `الكمية المباعة: ${amount.toFixed(2)} USDT\n` +
            `العمولة: $${fee.toFixed(2)} USDT\n` +
            `عملة الدفع: الليرة السورية (SYP)\n` +
            `سعر الصرف المعتمد: ${sypRate.toLocaleString("en-US")} ل.س\n` +
            `المستحق للعميل: ${sypTotal.toLocaleString("en-US")} ل.س\n` +
            `عنوان شام كاش الخاص بالعميل: ${shamAddress}\n` +
            `اسم حساب شام كاش الكامل: ${shamFullName}\n` +
            `الشبكة المرسلة: ${network}\n` +
            `عنوان محفظة المتجر: ${storeWalletAddr}\n` +
            `رقم واتساب للتواصل: ${whatsappContact}\n` +
            `الوقت: ${timeStr}`;
        }
      }
    }

    try {
      showStatus("ok", "جاري إرسال الطلب...");
      await sendTelegramNotification(detailsText, primaryReceiptFile, extraQrFile, orderId, quickCopyText);

      const saved = getSavedTransactions();
      saved.unshift({
        id: orderId,
        typeLabel: mode === "buy" ? "شراء USDT" : "بيع USDT",
        amount: amount.toFixed(2),
        summary: summaryText,
        time: timeStr,
        status: "pending",
        rejectReason: ""
      });
      setSavedTransactions(saved);
      renderTransactionHistory();

      orderForm.reset();
      buyerQrPreviewBox?.classList.add("hidden");
      buyPreviewBox?.classList.add("hidden");
      sellPreviewBox?.classList.add("hidden");
      if (buyerQrPreviewImg) buyerQrPreviewImg.removeAttribute("src");
      if (buyPreviewImg) buyPreviewImg.removeAttribute("src");
      if (sellPreviewImg) sellPreviewImg.removeAttribute("src");
      updateWalletAndLabels();
      updatePayoutFields();
      syncRequiredAttributes();
      updateCalculations();
      showStatus("ok", `تم إرسال طلبك بنجاح! رقم الطلب: ${orderId}`);
    } catch (err) {
      showStatus("err", `تعذر إرسال الطلب: ${err.message}`);
    }
  });

  syncFeeLabels();
  renderRateBadge();
  updateWalletAndLabels();
  updatePayoutFields();
  syncRequiredAttributes();
  updateCalculations();
  renderTransactionHistory();
  renderChatMessages();
  refreshRateFromGitHub();
  setInterval(refreshRateFromGitHub, 120000);
  syncFromBot();
  setInterval(syncFromBot, 7000);
});
