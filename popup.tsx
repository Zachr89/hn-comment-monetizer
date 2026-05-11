import { useEffect, useState } from "react"
import { Storage } from "@plasmohq/storage"
import { useStorage } from "@plasmohq/storage/hook"

import "./popup.css"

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

function IndexPopup() {
  const [comments] = useStorage<CommentData[]>("comments", [])
  const [settings] = useStorage<UserSettings>("settings", {
    isPremium: false,
    exportCount: 0,
    lastResetDate: new Date().toISOString()
  })
  const [activeTab, setActiveTab] = useState<"dashboard" | "comments" | "settings">("dashboard")
  const [selectedComment, setSelectedComment] = useState<CommentData | null>(null)

  const unmonnetizedComments = comments.filter(c => !c.exported)
  const monetizedComments = comments.filter(c => c.exported)
  const totalRevenue = monetizedComments.reduce((sum, c) => sum + (c.revenue || 0), 0)
  const totalViews = monetizedComments.reduce((sum, c) => sum + (c.views || 0), 0)

  const handleExport = async (comment: CommentData) => {
    if (!settings.isPremium && settings.exportCount >= 5) {
      alert("Free tier limit reached (5/month). Upgrade to Premium for unlimited exports!")
      chrome.tabs.create({ url: chrome.runtime.getURL("tabs/pricing.html") })
      return
    }

    // In production, this would POST to user's blog webhook
    console.log("Exporting comment:", comment)

    // Update comment as exported
    const updatedComments = comments.map(c => 
      c.id === comment.id ? { ...c, exported: true } : c
    )
    await storage.set("comments", updatedComments)

    // Increment export count for free users
    if (!settings.isPremium) {
      await storage.set("settings", {
        ...settings,
        exportCount: settings.exportCount + 1
      })
    }

    alert("Comment exported to your blog!")
  }

  const handleUpgrade = () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("tabs/pricing.html") })
  }

  return (
    <div className="popup-container">
      <header className="popup-header">
        <h1>💰 HN Comment Monetizer</h1>
        <div className="account-badge">
          {settings.isPremium ? "✨ Premium" : `Free (${settings.exportCount}/5)`}
        </div>
      </header>

      <nav className="popup-nav">
        <button 
          className={activeTab === "dashboard" ? "active" : ""}
          onClick={() => setActiveTab("dashboard")}
        >
          Dashboard
        </button>
        <button 
          className={activeTab === "comments" ? "active" : ""}
          onClick={() => setActiveTab("comments")}
        >
          Comments ({unmonnetizedComments.length})
        </button>
        <button 
          className={activeTab === "settings" ? "active" : ""}
          onClick={() => setActiveTab("settings")}
        >
          Settings
        </button>
      </nav>

      <main className="popup-content">
        {activeTab === "dashboard" && (
          <div className="dashboard">
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-value">{comments.length}</div>
                <div className="stat-label">Total Comments</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{monetizedComments.length}</div>
                <div className="stat-label">Monetized</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{totalViews}</div>
                <div className="stat-label">Total Views</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">${(totalRevenue / 100).toFixed(2)}</div>
                <div className="stat-label">Revenue</div>
              </div>
            </div>

            {unmonnetizedComments.length > 0 && (
              <div className="quick-actions">
                <h3>Ready to Monetize</h3>
                {unmonnetizedComments.slice(0, 3).map(comment => (
                  <div key={comment.id} className="quick-comment">
                    <div className="comment-preview">
                      {comment.text.substring(0, 100)}...
                    </div>
                    <button 
                      className="btn-primary"
                      onClick={() => handleExport(comment)}
                    >
                      Export to Blog
                    </button>
                  </div>
                ))}
              </div>
            )}

            {!settings.isPremium && (
              <div className="upgrade-cta">
                <h3>Unlock Full Potential</h3>
                <p>Premium features: Unlimited exports, AI suggestions, revenue analytics</p>
                <button className="btn-upgrade" onClick={handleUpgrade}>
                  Upgrade to Premium - $12/mo
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === "comments" && (
          <div className="comments-list">
            {unmonnetizedComments.length === 0 ? (
              <div className="empty-state">
                <p>No comments saved yet!</p>
                <p style={{ fontSize: "0.9em", color: "#666" }}>
                  Visit HN or Reddit and click "💰 Monetize" next to your comments
                </p>
              </div>
            ) : (
              unmonnetizedComments.map(comment => (
                <div key={comment.id} className="comment-card">
                  <div className="comment-meta">
                    <span className="platform-badge">{comment.platform.toUpperCase()}</span>
                    {comment.score !== undefined && (
                      <span className="score-badge">↑ {comment.score}</span>
                    )}
                    <span className="date">
                      {new Date(comment.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="comment-text">
                    {comment.text.length > 200 
                      ? `${comment.text.substring(0, 200)}...` 
                      : comment.text}
                  </div>
                  <div className="comment-actions">
                    <button 
                      className="btn-secondary"
                      onClick={() => setSelectedComment(comment)}
                    >
                      View Full
                    </button>
                    <button 
                      className="btn-primary"
                      onClick={() => handleExport(comment)}
                    >
                      Export to Blog
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "settings" && (
          <div className="settings">
            <div className="setting-group">
              <label>Blog Webhook URL</label>
              <input 
                type="url" 
                placeholder="https://your-blog.com/api/posts"
                defaultValue={settings.blogWebhook}
                onChange={async (e) => {
                  await storage.set("settings", {
                    ...settings,
                    blogWebhook: e.target.value
                  })
                }}
              />
              <small>We'll POST exported comments here</small>
            </div>

            <div className="setting-group">
              <label>API Key (optional)</label>
              <input 
                type="password" 
                placeholder="Your blog API key"
                defaultValue={settings.apiKey}
                onChange={async (e) => {
                  await storage.set("settings", {
                    ...settings,
                    apiKey: e.target.value
                  })
                }}
              />
            </div>

            <div className="setting-group">
              <h3>Account Status</h3>
              <p>
                {settings.isPremium 
                  ? "✨ Premium - Unlimited exports"
                  : `Free tier - ${settings.exportCount}/5 exports this month`}
              </p>
              {!settings.isPremium && (
                <button className="btn-upgrade" onClick={handleUpgrade}>
                  Upgrade to Premium
                </button>
              )}
            </div>

            <div className="setting-group">
              <button 
                className="btn-danger"
                onClick={async () => {
                  if (confirm("Clear all saved comments?")) {
                    await storage.set("comments", [])
                    alert("All comments cleared!")
                  }
                }}
              >
                Clear All Data
              </button>
            </div>
          </div>
        )}
      </main>

      {selectedComment && (
        <div className="modal-overlay" onClick={() => setSelectedComment(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3>Full Comment</h3>
            <div className="comment-meta">
              <span className="platform-badge">{selectedComment.platform.toUpperCase()}</span>
              {selectedComment.score !== undefined && (
                <span className="score-badge">↑ {selectedComment.score}</span>
              )}
            </div>
            <p style={{ marginTop: "1em", whiteSpace: "pre-wrap" }}>
              {selectedComment.text}
            </p>
            <div style={{ marginTop: "1em" }}>
              <a href={selectedComment.url} target="_blank" rel="noopener noreferrer">
                View on {selectedComment.platform.toUpperCase()}
              </a>
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setSelectedComment(null)}>
                Close
              </button>
              <button 
                className="btn-primary"
                onClick={() => {
                  handleExport(selectedComment)
                  setSelectedComment(null)
                }}
              >
                Export to Blog
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default IndexPopup
