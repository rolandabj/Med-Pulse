import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import webPush from "web-push";
import fs from "fs";

// Load VAPID keys
let vapidKeys = { publicKey: '', privateKey: '' };
try {
  const keysPath = path.join(process.cwd(), 'vapid-keys.json');
  if (fs.existsSync(keysPath)) {
    vapidKeys = JSON.parse(fs.readFileSync(keysPath, 'utf8'));
    webPush.setVapidDetails(
      'mailto:test@example.com',
      vapidKeys.publicKey,
      vapidKeys.privateKey
    );
  }
} catch (e) {
  console.error("Error loading vapid keys:", e);
}

// @ts-ignore - To avoid full type declarations for web-push subscriptions here
const activeSubscriptionsArr: { sub: webPush.PushSubscription, tasks: { task: { id: string, text: string, alarmTime: string }, entityName: string }[] }[] = [];

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '5mb' }));

  app.post('/api/push/schedule', (req, res) => {
    const { subscription, tasks } = req.body;
    if (!subscription) return res.status(400).send('No subscription');
    
    const existing = activeSubscriptionsArr.find(s => s.sub.endpoint === subscription.endpoint);
    if (existing) {
      existing.tasks = tasks || [];
    } else {
      activeSubscriptionsArr.push({ sub: subscription, tasks: tasks || [] });
    }

    res.json({ success: true });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Background interval to send web pushes
  setInterval(() => {
    const nowMs = Date.now();
    for (const subItem of activeSubscriptionsArr) {
      if (!subItem.tasks) continue;
      
      const toRemove: number[] = [];
      subItem.tasks.forEach((item: { task: { id: string, text: string, alarmTime: string }, entityName: string }, i: number) => {
        const tMs = new Date(item.task.alarmTime).getTime();
        // If it's time to fire (or past due by less than 5 minutes)
        if (tMs <= nowMs && nowMs - tMs < 5 * 60 * 1000) {
          const payload = JSON.stringify({
            title: 'Task Reminder',
            body: `${item.task.text} for ${item.entityName}`,
            tag: `reminder-${item.task.id}`
          });
          webPush.sendNotification(subItem.sub, payload, {
            urgency: 'high'
          }).catch(e => console.error("WebPush Error:", e));
          toRemove.push(i);
        } else if (nowMs - tMs >= 5 * 60 * 1000) {
          // Task too old, remove it
          toRemove.push(i);
        }
      });
      // Remove notified tasks
      for (let i = toRemove.length - 1; i >= 0; i--) {
        subItem.tasks.splice(toRemove[i], 1);
      }
    }
  }, 10000);

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
