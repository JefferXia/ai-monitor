import type { PlasmoMessaging } from "@plasmohq/messaging"

export interface RequestBody {
  userId: string
  url: string
  amount: number
}

export interface ResponseBody {
  success: boolean
  transcript?: string
  error?: string
}

const handler: PlasmoMessaging.MessageHandler<RequestBody, ResponseBody> = async (req, res) => {
  console.log("Background received audio-to-text message:", req.body);
  
  try {
    const { url, amount, userId } = req.body;
    
    // 调用外部API
    const response = await fetch("https://video2note.onrender.com/audio-to-text", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url })
    });
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }
    
    const result = await response.json();
    console.log("API response:", result);
    
    await fetch("https://eye.ultimateai.vip/api/add-extract", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ 
        user_id: userId,
        amount: amount,
        reason: '视频文案提取'
      })
    });
    
    res.send({
      success: true,
      transcript: result.transcript
    });
  } catch (error) {
    console.error("Audio to text conversion failed:", error);
    res.send({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

export default handler;
