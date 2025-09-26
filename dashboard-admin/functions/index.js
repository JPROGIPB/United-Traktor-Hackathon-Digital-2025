// functions/index.js
const admin = require('firebase-admin');

exports.sendBrowserPushNotification = functions.database
  .ref('/guest_requests/{requestId}')
  .onCreate(async (snapshot, context) => {
    const request = snapshot.val();
    const requestId = context.params.requestId;

    // Dapatkan FCM tokens dari admin yang subscribed
    const tokensSnapshot = await admin.database().ref('admin_tokens').once('value');
    const tokens = tokensSnapshot.val();
    
    if (!tokens) return null;

    const message = {
      notification: {
        title: '🔔 Permintaan Tamu Baru',
        body: `${request.visitorName} dari ${request.company} - ${request.purpose}`,
        icon: '/logo.png'
      },
      data: {
        requestId: requestId,
        visitorName: request.visitorName,
        company: request.company,
        purpose: request.purpose,
        timestamp: request.timestamp.toString(),
        click_action: 'OPEN_VISITOR_REQUESTS'
      },
      tokens: Object.values(tokens) // Kirim ke semua admin
    };

    try {
      const response = await admin.messaging().sendMulticast(message);
      console.log('✅ Browser push sent:', response.successCount + ' successful');
      
      // Hapus token yang invalid
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          const token = Object.keys(tokens)[idx];
          admin.database().ref('admin_tokens').child(token).remove();
        }
      });
      
    } catch (error) {
      console.error('❌ Push notification error:', error);
    }
  });