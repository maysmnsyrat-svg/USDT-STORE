document.addEventListener("DOMContentLoaded", () => {
  const cfg = typeof STORE_CONFIG !== "undefined" ? STORE_CONFIG : {};
  const sypRate = Number(cfg.SYP_RATE) || 15475;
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
  const supportPhone = cfg.SUPPORT_PHONE || "";
  const whatsappNumber = cfg.WHATSAPP_NUMBER || "";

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
  const qrBoxEl = document.getElementById("shamcashQrBox");
  const qrImgEl = document.getElementById("shamcashQrImg");
  const copyWalletBtn = document.getElementById("copyWalletBtn");
  const feeAmountEl = document.getElementById("feeAmount");
  const totalPayableEl = document.getElementById("totalPayable");
  const payoutSummaryEl = document.getElementById("payoutSummary");
  const orderForm = document.getElementById("orderForm");
  const statusMsg = document.getElementById("statusMsg");
  const historyListEl = document.getElementById("historyList");
  const supportLinkEl = document.getElementById("supportLink");

  let buyNameEl = document.getElementById("shamcashAccountNameDisplay");
  if (!buyNameEl && walletAddrEl && walletAddrEl.parentElement) {
    buyNameEl = document.createElement("div");
    buyNameEl.id = "shamcashAccountNameDisplay";
    buyNameEl.style.marginTop = "4px";
    buyNameEl.style.marginBottom = "8px";
    buyNameEl.style.fontSize = "0.9rem";
    buyNameEl.style.fontWeight = "600";
    buyNameEl.style.color = "#6ee7b7";
    walletAddrEl.insertAdjacentElement("afterend", buyNameEl);
  }

  if (amountInput) {
    amountInput.min = String(minAmount);
    amountInput.placeholder = `الحد الأدنى ${minAmount} دولار (USDT)`;
  }

  if (rateBadge) {
    rateBadge.textContent = `سعر الصرف اليوم: 1$ = ${sypRate.toLocaleString("en-US")} ل.س | الحد الأدنى: ${minAmount}$`;
  }

  if (supportLinkEl) {
    const cleanPhone = (whatsappNumber || supportPhone || "").replace(/[^0-9]/g, "");
    if (cleanPhone) {
      supportLinkEl.href = `https://wa.me/${cleanPhone}`;
      supportLinkEl.textContent = supportPhone || whatsappNumber;
    }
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
        qrImgEl.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(shamcashBuyAddr)}`;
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
    const amount = parseFloat(amountInput?.value) || 0;
    const fee = calcFee(amount);

    if (feeAmountEl) {
      feeAmountEl.textContent = `$${fee.toFixed(2)} USDT`;
    }

    if (mode === "buy") {
      const totalUsdt = amount > 0 ? amount + fee : 0;
      const totalSyp = Math.round(totalUsdt * sypRate);
      if (totalPayableEl) {
        totalPayableEl.textContent = `${totalSyp.toLocaleString("en-US")} ل.س (${totalUsdt.toFixed(2)} USDT)`;
      }
      if (payoutSummaryEl) {
        payoutSummaryEl.textContent = `ستستلم: ${amount.toFixed(2)} USDT`;
      }
    } else {
      const netUsdt = Math.max(0, amount - fee);
      const method = payoutMethodSelect ? payoutMethodSelect.value : "shamcash";
      if (method === "wish") {
        if (totalPayableEl) totalPayableEl.textContent = `$${netUsdt.toFixed(2)} USD (ويش موني)`;
        if (payoutSummaryEl) payoutSummaryEl.textContent = `المستحق للعميل: $${netUsdt.toFixed(2)}`;
      } else {
        const sypTotal = Math.round(netUsdt * sypRate);
        if (totalPayableEl) totalPayableEl.textContent = `${sypTotal.toLocaleString("en-US")} ل.س (شام كاش)`;
        if (payoutSummaryEl) payoutSummaryEl.textContent = `المستحق للعميل: ${sypTotal.toLocaleString("en-US")} ل.س`;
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
    const method = payoutMethodSelect ? payoutMethodSelect.value : "shamcash";
    wishFields?.classList.toggle("hidden", method !== "wish");
    shamcashFields?.classList.toggle("hidden", method !== "shamcash");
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

  async function syncStatusesFromBot() {
    const saved = getSavedTransactions();
    const pendingOrders = saved.filter((o) => o.status !== "done");
    if (!pendingOrders.length) return;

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
          for (const upd of data.result) {
            const cbData = upd.callback_query?.data || "";
            if (cbData.startsWith("complete:")) {
              completedIds.push(cbData.replace("complete:", "").trim());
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

      const totalUsdt = amount + fee;
      const totalSyp = Math.round(totalUsdt * sypRate);
      summaryText = `الدفع: ${totalSyp.toLocaleString("en-US")} ل.س (${totalUsdt.toFixed(2)} USDT)`;
      quickCopyText = `الطلب: ${orderId} | المبلغ: ${amount.toFixed(2)} USDT | الشبكة: ${network} | المحفظة: ${destWallet} | واتساب: ${whatsappContact}`;
      detailsText =
        `🟢 طلب شراء USDT جديد\n` +
        `رقم الطلب: ${orderId}\n` +
        `الكمية المطلوبة: ${amount.toFixed(2)} USDT\n` +
        `العمولة: $${fee.toFixed(2)} USDT\n` +
        `الإجمالي المطلوب: ${totalSyp.toLocaleString("en-US")} ل.س (${totalUsdt.toFixed(2)} USDT)\n` +
        `عنوان شام كاش المحوّل إليه: ${shamcashBuyAddr}\n` +
        `اسم حساب شام كاش: ${shamcashBuyName}\n` +
        `الشبكة: ${network}\n` +
        `عنوان محفظة العميل (${network}): ${destWallet}\n` +
        `رقم واتساب للتواصل: ${whatsappContact}\n` +
        `الوقت: ${timeStr}`;
    } else {
      const method = payoutMethodSelect?.value || "shamcash";
      const netUsdt = Math.max(0, amount - fee);
      const whatsappContact = document.getElementById("sellerWhatsapp")?.value.trim() || "";
      receiptFile = sellReceiptInput?.files?.[0] || null;

      if (!whatsappContact) {
        showStatus("err", "يرجى إدخال رقم واتساب للتواصل عند الضرورة.");
        return;
      }

      const storeWalletAddr = network === "TRC20" ? wallets.TRC20 : wallets.BEP20;

      if (method === "wish") {
        const wishName = document.getElementById("wishAccountName")?.value.trim() || "";
        const wishNumber = document.getElementById("wishAccountNumber")?.value.trim() || "";
        if (!wishName) {
          showStatus("err", "يرجى إدخال اسم حساب ويش موني.");
          return;
        }
        if (!wishNumber) {
          showStatus("err", "يرجى إدخال رقم حساب ويش موني.");
          return;
        }
        summaryText = `استلام: $${netUsdt.toFixed(2)} (ويش موني)`;
        quickCopyText = `الطلب: ${orderId} | المبلغ: ${amount.toFixed(2)} USDT | ويش موني: ${wishName} - ${wishNumber} | واتساب: ${whatsappContact}`;
        detailsText =
          `🔵 طلب بيع USDT جديد (ويش موني)\n` +
          `رقم الطلب: ${orderId}\n` +
          `الكمية المباعة: ${amount.toFixed(2)} USDT\n` +
          `العمولة: $${fee.toFixed(2)} USDT\n` +
          `المستحق للعميل: $${netUsdt.toFixed(2)}\n` +
          `الشبكة المرسلة: ${network}\n` +
          `عنوان محفظة المتجر: ${storeWalletAddr}\n` +
          `اسم حساب ويش موني: ${wishName}\n` +
          `رقم حساب ويش موني: ${wishNumber}\n` +
          `رقم واتساب للتواصل: ${whatsappContact}\n` +
          `الوقت: ${timeStr}`;
      } else {
        const shamAddress = document.getElementById("shamcashAddress")?.value.trim() || "";
        if (!shamAddress) {
          showStatus("err", "يرجى ادخال عنوان شام كاش الخاص بك");
          return;
        }
        const sypTotal = Math.round(netUsdt * sypRate);
        summaryText = `استلام: ${sypTotal.toLocaleString("en-US")} ل.س (شام كاش)`;
        quickCopyText = `الطلب: ${orderId} | المبلغ: ${amount.toFixed(2)} USDT | شام كاش: ${shamAddress} | واتساب: ${whatsappContact}`;
        detailsText =
          `🟡 طلب بيع USDT جديد (شام كاش)\n` +
          `رقم الطلب: ${orderId}\n` +
          `الكمية المباعة: ${amount.toFixed(2)} USDT\n` +
          `العمولة: $${fee.toFixed(2)} USDT\n` +
          `سعر الصرف المعتمد: ${sypRate.toLocaleString("en-US")} ل.س\n` +
          `المستحق للعميل: ${sypTotal.toLocaleString("en-US")} ل.س\n` +
          `الشبكة المرسلة: ${network}\n` +
          `عنوان محفظة المتجر: ${storeWalletAddr}\n` +
          `عنوان شام كاش الخاص بالعميل: ${shamAddress}\n` +
          `رقم واتساب للتواصل: ${whatsappContact}\n` +
          `الوقت: ${timeStr}`;
      }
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

  updateWalletAndLabels();
  updatePayoutFields();
  updateCalculations();
  renderTransactionHistory();
  syncStatusesFromBot();
  setInterval(syncStatusesFromBot, 15000);
});
