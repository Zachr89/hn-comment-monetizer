import { Storage } from "@plasmohq/storage"

const storage = new Storage()

interface CommentData {
  id: string
  text: string
  url: string
  timestamp: number
  platform: "hn" | "reddit"
  score?: number
  author?: string
  exported?: boolean
  views?: number
  clicks?: number
  revenue?: number
}

interface UserSettings {
  blogWebhook?: string
  apiKey?: string
  isPremium: boolean
  exportCount: number
  lastResetDate: string
}

// Initialize default settings
async function initializeSettings() {
  const settings = await storage.get("settings")
  if (!settings) {
    await storage.set("settings", {
      isPremium: false,
      exportCount: 0,
      lastResetDate: new Date().toISOString()
    })
  }
}

initializeSettings()

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "MONETIZE_COMMENT") {
    handleMonetizeComment(request.data)
      .then(() => sendResponse({ success: true }))
      .catch(err => sendResponse({ success: false, error: err.message }))
    return true // Keep channel open for async response
  }
})

async function handleMonetizeComment(comment: CommentData) {
  // Get existing comments
  const comments = await storage.get("comments") || []
  
  // Check if already saved
  const exists = comments.find((c: CommentData) => c.id === comment.id)
  if (exists) return

  // Save comment
  comments.push(comment)
  await storage.set("comments", comments)

  // Show notification
  chrome.notifications.create({
    type: "basic",
    iconUrl: chrome.runtime.getURL("assets/icon.png"),
    title: "Comment Saved!",
    message: `Saved ${comment.platform.toUpperCase()} comment for monetization`,
    priority: 1
  })

  // Check for monetization suggestions
  analyzeCommentForSuggestions(comment)
}

async function analyzeCommentForSuggestions(comment: CommentData) {
  // Simple heuristic-based suggestion system
  // In production, this would call an AI API
  
  const suggestions: string[] = []
  
  // Check for tutorial/how-to content
  if (/how to|tutorial|guide|step by step|walkthrough/i.test(comment.text)) {
    suggestions.push("💡 This could be a $29 video course")
  }
  
  // Check for tool/library mentions
  if (/built|created|made|using|with/i.test(comment.text)) {
    suggestions.push("🛠️ This could be a $49 tool/template")
  }
  
  // Check for problem-solution pattern
  if (/problem|issue|solved|fix|solution/i.test(comment.text)) {
    suggestions.push("📝 This could be a consulting service offer")
  }
  
  // Check for data/research
  if (/analyzed|tested|measured|benchmark|data/i.test(comment.text)) {
    suggestions.push("📊 This could be a premium research report")
  }

  if (suggestions.length > 0) {
    const allSuggestions = await storage.get("suggestions") || []
    allSuggestions.push({
      commentId: comment.id,
      suggestions,
      timestamp: Date.now()
    })
    await storage.set("suggestions", allSuggestions)
  }
}

// Reset export count monthly for free users
setInterval(async () => {
  const settings: UserSettings = await storage.get("settings")
  if (!settings || settings.isPremium) return

  const lastReset = new Date(settings.lastResetDate)
  const now = new Date()
  
  if (now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
    settings.exportCount = 0
    settings.lastResetDate = now.toISOString()
    await storage.set("settings", settings)
  }
}, 1000 * 60 * 60) // Check hourly
