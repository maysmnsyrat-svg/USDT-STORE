document.addEventListener("DOMContentLoaded", () => {
  const cfg = typeof STORE_CONFIG !== "undefined" ? STORE_CONFIG : {};
  let sypRate = Number(cfg.SYP_RATE) || 15475;
  const remoteConfigUrl = (cfg.REMOTE_CONFIG_URL || "").trim();
  const minAmount = Number(cfg.MIN_AMOUNT_USDT) || 40;
  const feePer100 = Number(cfg.FEE_PER_100_USDT) || 6;
  const shamcashBuyAddr = cfg.SHAMCASH_BUY_ADDRESS || "6a652c5d4786bcc452b5dd4fa54e03ef";
  const shamcashBuyName = "رحاب زكريا النصيرات";
  const wallets = cfg.WALLETS || {
    TRC20: "TQKKGjNJqskAHKQys9NVLvHJcTfpVdWLBv",
    BEP20: "0x0f838bb87d06e3e00973dc2a9c54e497aa3a0ae8"
  };
  const botToken = (cfg.TELEGRAM_BOT_TOKEN || "").trim();
  const chatId = (cfg.TELEGRAM_CHAT_ID || "").trim();
  const gasWebhookUrl = (cfg.GAS_WEBHOOK_URL || "").trim();
  const maintenanceNoticeText =
    "يتم حاليا تحديث بيانات الموقع لتحسين تجربتكم شكرا لانتظاركم سنعود بعد قليل";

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
  const buyReceiptInput = document.getElementById("buyReceipt");
  const buyPreviewBox = document.getElementById("buyPreviewBox");
  const buyPreviewImg = document.getElementById("buyPreviewImg");

  const payoutMethodSelect = document.getElementById("payoutMethod");
  const wishFields = document.getElementById("wishFields");
  const shamcashFields = document.getElementById("shamcashFields");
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
    return Math.ceil(usdt / 100) * feePer100;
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

    if (mode === "buy") {
      if (walletBoxTitle) {
        walletBoxTitle.textContent = "تنويه حول عنوان الاستلام";
      }
      if (walletAddrEl) {
        walletAddrEl.textContent = maintenanceNoticeText;
      }
      if (buyNameEl) {
        buyNameEl.textContent = "";
        buyNameEl.classList.add("hidden");
      }
      if (qrBoxEl) {
        qrBoxEl.classList.add("hidden");
      }
      if (copyWalletBtn) {
        copyWalletBtn.classList.add("hidden");
      }
    } else {
      if (copyWalletBtn) {
        copyWalletBtn.classList.remove("hidden");
      }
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
      const sypTotal = Math.round(netUsdt * sypRate);
      if (totalLabelEl) {
        totalLabelEl.textContent = "المستحق للعميل (شام كاش ل.س حصراً):";
      }
      if (totalPayableEl) {
        totalPayableEl.textContent = `${sypTotal.toLocaleString("en-US")} ل.س`;
      }
      if (payoutSummaryEl) {
        payoutSummaryEl.textContent = `ستستلم على شام كاش: ${sypTotal.toLocaleString("en-US")} ل.س`;
      }
      if (currencyRuleNoteEl) {
        currencyRuleNoteEl.textContent = "تنبيه: في حال البيع يتم الإرسال بالليرة السورية على حساب شام كاش حصراً.";
      }
    }
  }

  function setMode(newMode) {
    mode = newMode;
    buyBtn?.classList.toggle("active", mode === "buy");
    sellBtn?.classList.toggle("active", mode === "sell");
    buyFields?.classList.toggle("hidden", mode !== "buy");
    sellFields?.classList.toggle("hidden", mode !== "sell");
    updateWalletAndLabels();
    updateCalculations();
  }

  function updatePayoutFields() {
    if (payoutMethodSelect) {
      payoutMethodSelect.value = "shamcash";
    }
    wishFields?.classList.add("hidden");
    shamcashFields?.classList.remove("hidden");
    updateCalculations();
  }

  function bindImagePreview(fileInput, previewBox, previewImg) {
    fileInput?.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (!file || !previewBox || !previewImg) {
        previewBox?.classList.add("hidden");
        if (previewImg) previewImg.src = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        previewImg.src = reader.result;
        previewBox.classList.remove("hidden");
      };
      reader.readAsDataURL(file);
    });
  }

  function showStatus(type, text) {
    if (!statusMsg) return;
    statusMsg.className = `status-msg ${type}`;
    statusMsg.textContent = text;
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
        const isDone = o.status === "done";
        const statusHtml = isDone
          ? `<span class="badge-done">تم اتمام المعاملة</span>`
          : `<span class="badge-pending">قيد المراجعة</span>`;
        return `
          <div class="order-item">
            <div class="order-top">
              <strong>#${o.id} — ${o.typeLabel} | ${o.amount} USDT</strong>
              ${statusHtml}
            </div>
            <div>${o.summary}</div>
            <small style="color:var(--muted);">${o.time}</small>
          </div>
        `;
      })
      .join("");
  }

  async function syncFromBot() {
    const saved = getSavedTransactions();

    try {
      let completedIds = [];

      if (gasWebhookUrl) {
        const res = await fetch(`${gasWebhookUrl}?action=completed_orders`);
        const data = await res.json();
        if (Array.isArray(data.completed)) {
          completedIds = data.completed;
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
            }

            const msg = upd.message;
            const incomingText = (msg?.text || msg?.caption || "").trim();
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

      if (completedIds.length) {
        let changed = false;
        const updated = saved.map((item) => {
          if (completedIds.includes(item.id) && item.status !== "done") {
            changed = true;
            return { ...item, status: "done" };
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

  async function sendTelegramNotification(messageText, photoFile, orderId, quickCopyText) {
    if (!botToken || !chatId) {
      throw new Error("إعدادات بوت تيليغرام غير مكتملة في config.js");
    }

    const fullMessage =
      `${messageText}\n\n` +
      `📋 نسخ سريع لرقم الطلب وبيانات العميل:\n` +
      `<code>${quickCopyText}</code>`;

    const replyMarkup = JSON.stringify({
      inline_keyboard: [
        [
          {
            text: "✅ اتمام المعاملة",
            callback_data: `complete:${orderId}`
          }
        ]
      ]
    });

    if (photoFile) {
      const formData = new FormData();
      formData.append("chat_id", chatId);
      formData.append("caption", fullMessage);
      formData.append("parse_mode", "HTML");
      formData.append("reply_markup", replyMarkup);
      formData.append("photo", photoFile);

      const res = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
        method: "POST",
        body: formData
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.description || "فشل إرسال الصورة إلى تيليغرام");
      return;
    }

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: fullMessage,
        parse_mode: "HTML",
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "✅ اتمام المعاملة",
                callback_data: `complete:${orderId}`
              }
            ]
          ]
        }
      })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.description || "فشل إرسال الرسالة إلى تيليغرام");
  }

  buyBtn?.addEventListener("click", () => setMode("buy"));
  sellBtn?.addEventListener("click", () => setMode("sell"));
  amountInput?.addEventListener("input", updateCalculations);
  networkSelect?.addEventListener("change", () => {
    updateWalletAndLabels();
    updateCalculations();
  });
  payoutMethodSelect?.addEventListener("change", updatePayoutFields);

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

    const network = networkSelect?.value || "TRC20";
    const fee = calcFee(amount);
    const orderId = "ORD-" + Math.floor(100000 + Math.random() * 900000);
    const timeStr = new Date().toLocaleString("ar-SY");

    let detailsText = "";
    let summaryText = "";
    let quickCopyText = "";
    let receiptFile = null;

    if (mode === "buy") {
      const destWallet = buyerWalletInput?.value.trim() || "";
      const whatsappContact = document.getElementById("buyerWhatsapp")?.value.trim() || "";
      receiptFile = buyReceiptInput?.files?.[0] || null;

      if (!destWallet) {
        showStatus("err", network === "TRC20" ? "يرجى ادخال عنوان محفظتك TRC20" : "يرجى ادخال عنوان محفظتك BEP20");
        return;
      }
      if (!whatsappContact) {
        showStatus("err", "يرجى إدخال رقم واتساب للتواصل عند الضرورة.");
        return;
      }
      if (!receiptFile) {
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
        `رقم واتساب للتواصل: ${whatsappContact}\n` +
        `الوقت: ${timeStr}`;
    } else {
      const netUsdt = Math.max(0, amount - fee);
      const whatsappContact = document.getElementById("sellerWhatsapp")?.value.trim() || "";
      receiptFile = sellReceiptInput?.files?.[0] || null;

      if (!whatsappContact) {
        showStatus("err", "يرجى إدخال رقم واتساب للتواصل عند الضرورة.");
        return;
      }

      const storeWalletAddr = network === "TRC20" ? wallets.TRC20 : wallets.BEP20;
      const shamAddress = document.getElementById("shamcashAddress")?.value.trim() || "";
      if (!shamAddress) {
        showStatus("err", "يرجى ادخال عنوان شام كاش الخاص بك");
        return;
      }
      const sypTotal = Math.round(netUsdt * sypRate);
      summaryText = `استلام: ${sypTotal.toLocaleString("en-US")} ل.س (شام كاش ل.س حصراً)`;
      quickCopyText = `الطلب: ${orderId} | المبلغ: ${amount.toFixed(2)} USDT | المستحق: ${sypTotal.toLocaleString("en-US")} ل.س | شام كاش: ${shamAddress} | واتساب: ${whatsappContact}`;
      detailsText =
        `🟡 طلب بيع USDT جديد (شام كاش ل.س حصراً)\n` +
        `رقم الطلب: ${orderId}\n` +
        `الكمية المباعة: ${amount.toFixed(2)} USDT\n` +
        `العمولة: $${fee.toFixed(2)} USDT\n` +
        `سعر الصرف المعتمد: ${sypRate.toLocaleString("en-US")} ل.س\n` +
        `المستحق للعميل: ${sypTotal.toLocaleString("en-US")} ل.س (شام كاش ل.س حصراً)\n` +
        `الشبكة المرسلة: ${network}\n` +
        `عنوان محفظة المتجر: ${storeWalletAddr}\n` +
        `عنوان شام كاش الخاص بالعميل: ${shamAddress}\n` +
        `رقم واتساب للتواصل: ${whatsappContact}\n` +
        `الوقت: ${timeStr}`;
    }

    try {
      showStatus("ok", "جاري إرسال الطلب...");
      await sendTelegramNotification(detailsText, receiptFile, orderId, quickCopyText);

      const saved = getSavedTransactions();
      saved.unshift({
        id: orderId,
        typeLabel: mode === "buy" ? "شراء USDT" : "بيع USDT",
        amount: amount.toFixed(2),
        summary: summaryText,
        time: timeStr,
        status: "pending"
      });
      setSavedTransactions(saved);
      renderTransactionHistory();

      orderForm.reset();
      buyPreviewBox?.classList.add("hidden");
      sellPreviewBox?.classList.add("hidden");
      if (buyPreviewImg) buyPreviewImg.src = "";
      if (sellPreviewImg) sellPreviewImg.src = "";
      updateWalletAndLabels();
      updatePayoutFields();
      updateCalculations();
      showStatus("ok", `تم إرسال طلبك بنجاح! رقم الطلب: ${orderId}`);
    } catch (err) {
      showStatus("err", `تعذر إرسال الطلب: ${err.message}`);
    }
  });

  renderRateBadge();
  updateWalletAndLabels();
  updatePayoutFields();
  updateCalculations();
  renderTransactionHistory();
  renderChatMessages();
  refreshRateFromGitHub();
  setInterval(refreshRateFromGitHub, 120000);
  syncFromBot();
  setInterval(syncFromBot, 7000);
});
