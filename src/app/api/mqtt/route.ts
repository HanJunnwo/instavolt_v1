import { NextResponse } from 'next/server';
import { Redis } from '@upstash/redis';
import { nanoid } from 'nanoid';

let localMemoryStore: Record<string, any> = {};

// Optional Upstash Redis for persistence across serverless functions
const getRedis = () => {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  return null;
}

const redis = getRedis();

async function setStore(key: string, value: any) {
  if (redis) {
    await redis.set(key, JSON.stringify(value));
  } else {
    localMemoryStore[key] = value;
  }
}

async function getStore(key: string) {
  if (redis) {
    const data = await redis.get(key);
    return typeof data === 'string' ? JSON.parse(data) : data;
  } else {
    return localMemoryStore[key];
  }
}

async function deleteStore(key: string) {
  if (redis) {
    await redis.del(key);
  } else {
    delete localMemoryStore[key];
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, idMesin, data } = body;

    if (!idMesin) {
      return NextResponse.json({ success: false, error: 'idMesin is required' }, { status: 400 });
    }

    switch (action) {
      case 'register':
        // Generate a mock API key
        const apiKey = `sk_live_${nanoid(24)}`;
        return NextResponse.json({ success: true, apiKey });

      case 'getCommand':
        const pendingCommand = await getStore(`command:${idMesin}`);
        
        if (pendingCommand) {
          // Send command and remove from queue
          await deleteStore(`command:${idMesin}`);
          return NextResponse.json({
            success: true,
            hasCommand: true,
            data: pendingCommand
          });
        }
        
        return NextResponse.json({ success: true, hasCommand: false });

      case 'updateProgress':
        // The ESP32 sends progress updates
        // We will just echo it or save to a log (simplified here since MQTT handles realtime)
        const progress = data?.progress;
        const total = data?.total;
        console.log(`[HTTP] Progress ${idMesin}: ${progress}/${total}`);
        return NextResponse.json({ success: true });

      case 'complete':
        // The ESP32 sends completion
        await deleteStore(`command:${idMesin}`);
        return NextResponse.json({ success: true });
        
      case 'queueCommand':
         // Internal endpoint (Optional) used to queue HTTP commands from UI 
         // Realistically, the UI uses MQTT, but providing this for fallback HTTP test
         const newCmd = {
             transactionId: nanoid(10),
             startPosition: data.startPosition || 0,
             numberSequence: data.numberSequence
         };
         await setStore(`command:${idMesin}`, newCmd);
         return NextResponse.json({ success: true, queued: newCmd });

      default:
        return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
    }

  } catch (err: any) {
    console.error('API Error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
