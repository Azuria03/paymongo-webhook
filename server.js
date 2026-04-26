const express = require('express');
const app = express();

app.use(express.json());

// ===== Google Sheets Setup =====
const { google } = require('googleapis');

const auth = new google.auth.GoogleAuth({
  credentials: JSON.parse(process.env.GOOGLE_CREDENTIALS),
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

const sheets = google.sheets({ version: 'v4', auth });

// ===== Function to write to Google Sheets =====
async function writeToSheet(status, paymentId) {
  await sheets.spreadsheets.values.append({
    spreadsheetId: '1dQzg8JVI05ohxNB0UnEe_cu3wC3iCF5BjhvDQ-6tB5Y', // 🔥 REPLACE THIS
    range: 'Payment!A:C',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [
        [
  paymentId,
  status,
  new Date().toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
]
      ]
    }
  });
}

// ===== Webhook Endpoint =====
app.post('/paymongo-webhook', async (req, res) => {
  console.log("Webhook received!");

  const event = req.body.data;

  if (!event) {
    console.log("No event data");
    return res.sendStatus(400);
  }

  const type = event.attributes.type;
  const paymentData = event.attributes.data || {};

  // fallback-safe payment ID
  const paymentId = paymentData.id || 'no-id';

  console.log("Event:", type);

  try {
    // ✅ SUCCESS EVENTS (supports both direct & payment links)
    if (type === 'payment.paid' || type === 'link.payment.paid') {
      await writeToSheet('SUCCESS', paymentId);
      console.log("✅ Written SUCCESS to sheet");
    }

    // ❌ FAILED EVENTS
    if (type === 'payment.failed' || type === 'link.payment.failed') {
      await writeToSheet('FAILED', paymentId);
      console.log("❌ Written FAILED to sheet");
    }

  } catch (err) {
    console.error("❌ Sheet error:", err);
  }

  res.sendStatus(200);
});

// ===== Optional Test Route =====
app.get('/test', (req, res) => {
  res.send("Server is working!");
});

// ===== Start Server =====
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});