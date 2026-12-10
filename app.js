document.addEventListener("DOMContentLoaded", () => {
  const cfg = typeof STORE_CONFIG !== "undefined" ? STORE_CONFIG : {};
  const sypRate = Number(cfg.SYP_RATE) || 15475;
  const minAmount = Number(cfg.MIN_AMOUNT_USDT) || 50;
  const feePer100 = Number(cfg.FEE_PER_100_USDT) || 6;
  const wallets = cfg.WALLETS || {};
  const botToken = cfg.TELEGRAM_BOT_TOKEN || "";
  const chatId = cfg.TELEGRAM_CHAT_ID || "";
  const supportPhone = cfg.SUPPORT_PHONE || "";
  const whatsappNumber = cfg.WHATSAPP_NUMBER || "";

  let mode = "buy"; // "buy" or "sell"

  const rateBadge = document.getElementById("rateBadge");
  const buyBtn = document.getElementById("buyModeBtn");
  const sellBtn = document.getElementById("sellModeBtn");
  const amountInput = document.getElementById("amountUsdt");
  const networkSelect = document.getElementById("networkSelect");
  const buyFields = document.getElementById("buyFields");
  const sellFields = document.getElementById("sellFields");
  const payoutMethodSelect = document.getElementById("payoutMethod");
  const wishFields = document.getElementById("wishFields");
  const shamcashFields = document.getElementById("shamcashFields");
  const walletAddrEl = document.getElementById("walletAddress");
  const copyWalletBtn = document.getElementById("copyWalletBtn");
  const feeAmountEl = document.getElementById("feeAmount");
  const totalPayableEl = document.getElementById("totalPayable");
  const payoutSummaryEl = document.getElementById("payoutSummary");
  const orderForm = document.getElementById("orderForm");
  const statusMsg = document.getElementById("statusMsg");
  const recentOrdersEl = document.getElementById("recentOrders");
  const supportLinkEl = document.getElementById("supportLink");

  if (rateBadge) {
    rateBadge.textContent = `سعر الصرف اليوم: 1$ = ${sypRate.toLocaleString("en-US")} ل.س | الحد الأدنى: ${minAmount} USDT`;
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
    const increments = Math.ceil(usdt / 100);
    return increments * feePer100;
  }

  function updateWalletDisplay() {
    const net = networkSelect ? networkSelect.value : "BEP20";
    const addr = wallets[net] || "غير محدد";
    if (walletAddrEl) walletAddrEl.textContent = addr;
  }

  function updateCalculations() {
    const amount = parseFloat(amountInput?.value) || 0;
    const fee = calcFee(amount);

    if (feeAmountEl) {
      feeAmountEl.textContent = `$${fee.toFixed(2)} USDT`;
    }

    if (mode === "buy") {
      const totalUsdt = amount > 0 ? amount + fee : 0;
      if (totalPayableEl) {
        totalPayableEl.textContent = `${totalUsdt.toFixed(2)} USDT`;
      }
      if (payoutSummaryEl) {
        payoutSummaryEl.textContent = `ستستلم: ${amount.toFixed(2)} USDT`;
      }
    } else {
      const netUsdt = Math.max(0, amount - fee);
      const method = payoutMethodSelect ? payoutMethodSelect.value : "shamcash";
      if (method === "wish") {
        if (totalPayableEl) totalPayableEl.textContent = `${netUsdt.toFixed(2)} USD (Wish Money)`;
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
    updateCalculations();
  }

  function updatePayoutFields() {
    const method = payoutMethodSelect ? payoutMethodSelect.value : "shamcash";
    wishFields?.classList.toggle("hidden", method !== "wish");
    shamcashFields?.classList.toggle("hidden", method !== "shamcash");
    updateCalculations();
  }

  function showStatus(type, text) {
    if (!statusMsg) return;
    statusMsg.className = `status-msg ${type}`;
    statusMsg.textContent = text;
  }

  function renderRecentOrders() {
    if (!recentOrdersEl) return;
    const saved = JSON.parse(localStorage.getItem("usdt_store_orders") || "[]");
    if (!saved.length) {
      recentOrdersEl.innerHTML = "";
      return;
    }
    recentOrdersEl.innerHTML = saved
      .slice(0, 5)
      .map(
        (o) => `
      <div class="order-item">
        <strong>#${o.id}</strong> — ${o.typeLabel} | <b>${o.amount} USDT</b><br>
        <span>${o.summary}</span> • <small>${o.time}</small>
      </div>
    `
      )
      .join("");
  }

  async function sendTelegramNotification(messageText, photoFile) {
    if (!botToken || !chatId || botToken.includes("ضع_التوكن")) {
      throw new Error("إعدادات بوت تيليغرام غير مكتملة في config.js");
    }

    if (photoFile) {
      const formData = new FormData();
      formData.append("chat_id", chatId);
      formData.append("caption", messageText);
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
        text: messageText
      })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.description || "فشل إرسال الرسالة إلى تيليغرام");
  }

  buyBtn?.addEventListener("click", () => setMode("buy"));
  sellBtn?.addEventListener("click", () => setMode("sell"));
  amountInput?.addEventListener("input", updateCalculations);
  networkSelect?.addEventListener("change", () => {
    updateWalletDisplay();
    updateCalculations();
  });
  payoutMethodSelect?.addEventListener("change", updatePayoutFields);

  copyWalletBtn?.addEventListener("click", async () => {
    const addr = walletAddrEl?.textContent || "";
    if (!addr) return;
    try {
      await navigator.clipboard.writeText(addr);
      showStatus("ok", "تم نسخ عنوان المحفظة بنجاح.");
    } catch {
      showStatus("err", "تعذر النسخ تلقائياً، انسخ العنوان يدوياً.");
    }
  });

  orderForm?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const amount = parseFloat(amountInput?.value) || 0;
    if (amount < minAmount) {
      showStatus("err", `الحد الأدنى للطلب هو ${minAmount} USDT.`);
      return;
    }

    const network = networkSelect?.value || "BEP20";
    const fee = calcFee(amount);
    const orderId = "ORD-" + Math.floor(100000 + Math.random() * 900000);
    const timeStr = new Date().toLocaleString("ar-SY");

    let detailsText = "";
    let summaryText = "";
    let receiptFile = null;

    if (mode === "buy") {
      const destWallet = document.getElementById("buyerWallet")?.value.trim() || "";
      const customerContact = document.getElementById("buyerContact")?.value.trim() || "";
      receiptFile = document.getElementById("buyReceipt")?.files?.[0] || null;

      if (!destWallet) {
        showStatus("err", "يرجى إدخال عنوان محفظة الاستقبال الخاصة بالعميل.");
        return;
      }

      const totalUsdt = amount + fee;
      summaryText = `إجمالي الدفع: ${totalUsdt.toFixed(2)} USDT (${network})`;
      detailsText =
        `🟢 طلب شراء USDT جديد\n` +
        `رقم الطلب: ${orderId}\n` +
        `الكمية المطلوبة: ${amount.toFixed(2)} USDT\n` +
        `العمولة: $${fee.toFixed(2)} USDT\n` +
        `الإجمالي المطلوب تحويله: ${totalUsdt.toFixed(2)} USDT\n` +
        `الشبكة: ${network}\n` +
        `محفظة العميل: ${destWallet}\n` +
        `وسيلة التواصل: ${customerContact || "غير مذكور"}\n` +
        `الوقت: ${timeStr}`;
    } else {
      const method = payoutMethodSelect?.value || "shamcash";
      const netUsdt = Math.max(0, amount - fee);
      const customerContact = document.getElementById("sellerContact")?.value.trim() || "";
      receiptFile = document.getElementById("sellReceipt")?.files?.[0] || null;

      if (method === "wish") {
        const wishDetails = document.getElementById("wishAccount")?.value.trim() || "";
        if (!wishDetails) {
          showStatus("err", "يرجى إدخال بيانات حساب Wish Money.");
          return;
        }
        summaryText = `استلام: $${netUsdt.toFixed(2)} (Wish Money)`;
        detailsText =
          `🔵 طلب بيع USDT جديد (Wish Money)\n` +
          `رقم الطلب: ${orderId}\n` +
          `الكمية المباعة: ${amount.toFixed(2)} USDT\n` +
          `العمولة: $${fee.toFixed(2)} USDT\n` +
          `المستحق للعميل: $${netUsdt.toFixed(2)}\n` +
          `الشبكة المرسلة: ${network}\n` +
          `بيانات Wish Money: ${wishDetails}\n` +
          `وسيلة التواصل: ${customerContact || "غير مذكور"}\n` +
          `الوقت: ${timeStr}`;
      } else {
        const shamCode = document.getElementById("shamcashCode")?.value.trim() || "";
        if (!shamCode) {
          showStatus("err", "يرجى إدخال كود / حساب شام كاش.");
          return;
        }
        const sypTotal = Math.round(netUsdt * sypRate);
        summaryText = `استلام: ${sypTotal.toLocaleString("en-US")} ل.س (شام كاش)`;
        detailsText =
          `🟡 طلب بيع USDT جديد (شام كاش)\n` +
          `رقم الطلب: ${orderId}\n` +
          `الكمية المباعة: ${amount.toFixed(2)} USDT\n` +
          `العمولة: $${fee.toFixed(2)} USDT\n` +
          `سعر الصرف المعتمد: ${sypRate.toLocaleString("en-US")} ل.س\n` +
          `المستحق للعميل: ${sypTotal.toLocaleString("en-US")} ل.س\n` +
          `الشبكة المرسلة: ${network}\n` +
          `كود / حساب شام كاش: ${shamCode}\n` +
          `وسيلة التواصل: ${customerContact || "غير مذكور"}\n` +
          `الوقت: ${timeStr}`;
      }
    }

    try {
      showStatus("ok", "جاري إرسال الطلب...");
      await sendTelegramNotification(detailsText, receiptFile);

      const saved = JSON.parse(localStorage.getItem("usdt_store_orders") || "[]");
      saved.unshift({
        id: orderId,
        typeLabel: mode === "buy" ? "شراء USDT" : "بيع USDT",
        amount: amount.toFixed(2),
        summary: summaryText,
        time: timeStr
      });
      localStorage.setItem("usdt_store_orders", JSON.stringify(saved.slice(0, 20)));
      renderRecentOrders();

      orderForm.reset();
      updateWalletDisplay();
      updatePayoutFields();
      updateCalculations();
      showStatus("ok", `تم إرسال طلبك بنجاح! رقم الطلب: ${orderId}`);
    } catch (err) {
      showStatus("err", `تعذر إرسال الطلب: ${err.message}`);
    }
  });

  updateWalletDisplay();
  updatePayoutFields();
  updateCalculations();
  renderRecentOrders();
});
