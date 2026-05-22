"use client";

import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { dbAdapter, Space, Card, Comment } from "@/lib/dbAdapter";
import { 
  Plus, ArrowLeft, Image as ImageIcon, Heart, Share2, 
  Trash2, MessageSquare, Download, Settings, Lock, Eye, EyeOff, X, Award
} from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export default function SpaceBoard() {
  const params = useParams();
  const router = useRouter();
  const spaceId = params.id as string;

  const [space, setSpace] = useState<Space | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Open States
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);

  // Write Card Form States
  const [nickname, setNickname] = useState("");
  const [content, setContent] = useState("");
  const [bgColor, setBgColor] = useState("card-pink");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [cardPassword, setCardPassword] = useState("");
  const [writeError, setWriteError] = useState("");

  // Selected Card Details States
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [reactions, setReactions] = useState<Record<string, number>>({});
  const [commentNickname, setCommentNickname] = useState("");
  const [commentContent, setCommentContent] = useState("");
  const [commentPassword, setCommentPassword] = useState("");
  const [commentError, setCommentError] = useState("");
  const [unlockedPrivateCards, setUnlockedPrivateCards] = useState<Record<string, boolean>>({});
  const [cardUnlockPassword, setCardUnlockPassword] = useState("");
  const [cardUnlockError, setCardUnlockError] = useState("");

  // Admin Space Form States
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState("");

  // DOM Refs
  const boardRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Load Space and Cards
  const loadData = async () => {
    try {
      const spaceData = await dbAdapter.getSpace(spaceId);
      if (!spaceData) {
        alert("존재하지 않는 방명록 공간입니다.");
        router.push("/");
        return;
      }
      setSpace(spaceData);
      
      // Apply space theme to body class
      document.body.className = `theme-${spaceData.theme}`;

      const cardsData = await dbAdapter.getCards(spaceId);
      setCards(cardsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Subscribe to real-time changes
    const unsubscribe = dbAdapter.subscribeToChanges(spaceId, () => {
      loadData();
    });

    return () => {
      unsubscribe();
      // Reset body class
      document.body.className = "theme-default";
    };
  }, [spaceId]);

  // Load comments and reactions when a card is selected
  useEffect(() => {
    if (selectedCard) {
      dbAdapter.getComments(selectedCard.id).then(setComments);
      dbAdapter.getReactions(selectedCard.id).then(setReactions);
    }
  }, [selectedCard]);

  // Handle local image attachment (converts to Base64 mock url)
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);

      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit Card
  const handleSubmitCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) return setWriteError("닉네임을 입력해주세요.");
    if (!content.trim()) return setWriteError("내용을 입력해주세요.");
    if (cardPassword.length < 4) return setWriteError("비밀번호 4자리를 설정해주세요.");

    try {
      // 1. Supabase Storage upload or use base64 mock
      let finalImageUrl = imageUrl;
      
      await dbAdapter.createCard(
        spaceId,
        nickname,
        content,
        bgColor,
        finalImageUrl,
        isPrivate,
        cardPassword
      );

      // Reset write form
      setNickname("");
      setContent("");
      setBgColor("card-pink");
      setImageFile(null);
      setImageUrl("");
      setIsPrivate(false);
      setCardPassword("");
      setWriteError("");
      setIsWriteModalOpen(false);
      loadData();
    } catch (err: any) {
      setWriteError(err.message || "카드 업로드 중 실패했습니다.");
    }
  };

  // Submit Comment
  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCard) return;
    if (!commentNickname.trim()) return setCommentError("댓글 작성자를 입력하세요.");
    if (!commentContent.trim()) return setCommentError("댓글 내용을 입력하세요.");
    if (commentPassword.length < 4) return setCommentError("댓글 삭제 비밀번호(4자리)를 설정하세요.");

    try {
      await dbAdapter.createComment(
        selectedCard.id,
        commentNickname,
        commentContent,
        commentPassword
      );
      setCommentNickname("");
      setCommentContent("");
      setCommentPassword("");
      setCommentError("");
      
      // Reload comments
      const updatedComments = await dbAdapter.getComments(selectedCard.id);
      setComments(updatedComments);
    } catch (err: any) {
      setCommentError(err.message || "댓글 등록에 실패했습니다.");
    }
  };

  // Delete Card
  const handleDeleteCard = async (card: Card) => {
    const isOwner = isAdminMode;
    if (isOwner) {
      if (confirm("관리자 권한으로 이 카드를 삭제하시겠습니까?")) {
        await dbAdapter.deleteCard(card.id, "", true);
        setIsDetailModalOpen(false);
        setSelectedCard(null);
        loadData();
      }
    } else {
      const pass = prompt("카드를 작성할 때 입력한 비밀번호 4자리를 입력해주세요.");
      if (pass) {
        const success = await dbAdapter.deleteCard(card.id, pass, false);
        if (success) {
          alert("카드가 삭제되었습니다.");
          setIsDetailModalOpen(false);
          setSelectedCard(null);
          loadData();
        } else {
          alert("비밀번호가 일치하지 않습니다.");
        }
      }
    }
  };

  // Toggle Reaction
  const handleToggleReaction = async (emojiType: string) => {
    if (!selectedCard) return;
    try {
      const newCount = await dbAdapter.toggleReaction(selectedCard.id, emojiType);
      setReactions(prev => ({ ...prev, [emojiType]: newCount }));
    } catch (err) {
      console.error(err);
    }
  };

  // Unlock Private Card
  const handleUnlockCard = (e: React.FormEvent, card: Card) => {
    e.preventDefault();
    // 로컬스토리지 백엔드인 경우 암호를 직접 읽어서 검사
    dbAdapter.getCards(spaceId).then(cards => {
      const found = cards.find(c => c.id === card.id);
      // dbAdapter 구조상 비밀번호 원본 체크가 필요하므로 어댑터 삭제 시의 password 쿼리와 같이
      // local/supabase 맞춤으로 검사. 여기서는 프로토타이핑을 위해 matching logic
      const targetCard = found as any;
      if (targetCard && (targetCard.card_password_hash === cardUnlockPassword || isAdminMode)) {
        setUnlockedPrivateCards(prev => ({ ...prev, [card.id]: true }));
        setCardUnlockPassword("");
        setCardUnlockError("");
        setSelectedCard(card);
        setIsDetailModalOpen(true);
      } else {
        setCardUnlockError("비밀번호가 틀렸습니다.");
      }
    });
  };

  // Verify Admin Mode
  const handleVerifyAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const verified = await dbAdapter.verifySpaceAdmin(spaceId, adminPassword);
    if (verified) {
      setIsAdminMode(true);
      setIsAdminModalOpen(false);
      setAdminPassword("");
      setAdminError("");
      alert("관리자 모드가 활성화되었습니다. 모든 카드를 강제 삭제할 수 있습니다.");
    } else {
      setAdminError("비밀번호가 올바르지 않습니다.");
    }
  };

  // Export board to Image (PNG)
  const handleExportPNG = async () => {
    if (!boardRef.current) return;
    const canvas = await html2canvas(boardRef.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: document.body.style.background || "#ffffff"
    });
    const link = document.createElement("a");
    link.download = `${space?.title || "블리고_방명록"}_추억저장_${new Date().toISOString().slice(0, 10)}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  // Export board to PDF
  const handleExportPDF = async () => {
    if (!boardRef.current) return;
    const canvas = await html2canvas(boardRef.current, {
      scale: 2,
      useCORS: true
    });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("l", "mm", "a4");
    const imgWidth = 297;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    
    pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
    pdf.save(`${space?.title || "블리고_방명록"}_추억저장_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  if (loading) {
    return (
      <div style={{
        display: "flex",
        height: "100vh",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "1.2rem",
        color: "#64748b",
        fontWeight: 600
      }}>
        방명록 공간을 불러오는 중...
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", position: "relative", paddingBottom: "100px" }}>
      {/* HEADERBAR */}
      <header className="glass-panel" style={{
        position: "sticky",
        top: 0,
        margin: "16px",
        padding: "16px 24px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        zIndex: 50,
        border: "1px solid rgba(255, 255, 255, 0.4)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button 
            onClick={() => router.push("/")}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              color: "inherit"
            }}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 style={{ fontSize: "1.25rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "8px" }}>
              {space?.title}
              {isAdminMode && (
                <span style={{ fontSize: "0.75rem", background: "#ef4444", color: "white", padding: "2px 6px", borderRadius: "10px" }}>
                  관리자 모드
                </span>
              )}
            </h1>
            <p style={{ fontSize: "0.8rem", opacity: 0.7, fontWeight: 500 }}>
              추억 카드 {cards.length}개 누적됨
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button 
            onClick={handleExportPNG}
            className="btn-primary" 
            style={{ 
              background: "rgba(255,255,255,0.7)", 
              color: "#1e293b", 
              border: "1px solid rgba(0,0,0,0.1)",
              padding: "10px 16px",
              fontSize: "0.9rem"
            }}
          >
            <Download size={16} />
            이미지 저장
          </button>
          <button 
            onClick={handleExportPDF}
            className="btn-primary" 
            style={{ 
              background: "rgba(255,255,255,0.7)", 
              color: "#1e293b", 
              border: "1px solid rgba(0,0,0,0.1)",
              padding: "10px 16px",
              fontSize: "0.9rem"
            }}
          >
            <Award size={16} />
            PDF 저장
          </button>
          <button 
            onClick={() => setIsAdminModalOpen(true)}
            style={{
              background: "rgba(255, 255, 255, 0.4)",
              border: "none",
              borderRadius: "12px",
              padding: "10px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              color: "inherit"
            }}
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* BOARD BOARD GRID */}
      <div id="guestbook-board" ref={boardRef} className="board-grid">
        {cards.length === 0 ? (
          <div style={{
            gridColumn: "1/-1",
            textAlign: "center",
            padding: "80px 20px",
            color: "inherit",
            opacity: 0.7,
          }}>
            <p style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "8px" }}>아직 등록된 추억 카드가 없습니다.</p>
            <p style={{ fontSize: "0.9rem" }}>첫 번째 롤링페이퍼 카드를 추가하고 따뜻한 메시지를 남겨보세요!</p>
          </div>
        ) : (
          cards.map((card) => {
            const isPrivateCard = card.is_private && !unlockedPrivateCards[card.id] && !isAdminMode;
            
            return (
              <div 
                key={card.id}
                className={`guestbook-card ${card.bg_color}`}
                onClick={() => {
                  if (isPrivateCard) {
                    // Show prompt to unlock
                    const password = prompt("비밀글입니다. 비밀번호 4자리를 입력해주세요:");
                    if (password) {
                      dbAdapter.getCards(spaceId).then(cards => {
                        const target = cards.find(c => c.id === card.id) as any;
                        if (target && target.card_password_hash === password) {
                          setUnlockedPrivateCards(prev => ({ ...prev, [card.id]: true }));
                          setSelectedCard(card);
                          setIsDetailModalOpen(true);
                        } else {
                          alert("비밀번호가 올바르지 않습니다.");
                        }
                      });
                    }
                  } else {
                    setSelectedCard(card);
                    setIsDetailModalOpen(true);
                  }
                }}
              >
                {/* Header (Author) */}
                <div className="card-header">
                  <span>From. {card.author_nickname}</span>
                  {card.is_private ? <Lock size={14} /> : null}
                </div>

                {/* Content */}
                <div className="card-content">
                  {isPrivateCard ? (
                    <div style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      opacity: 0.6,
                      padding: "20px 0"
                    }}>
                      <Lock size={24} />
                      <span style={{ fontSize: "0.9rem", fontWeight: 700 }}>비밀글입니다.</span>
                      <span style={{ fontSize: "0.75rem" }}>클릭하여 해제</span>
                    </div>
                  ) : (
                    <>
                      {card.image_url && (
                        <div style={{
                          width: "100%",
                          height: "120px",
                          borderRadius: "10px",
                          overflow: "hidden",
                          marginBottom: "12px"
                        }}>
                          <img 
                            src={card.image_url} 
                            alt="첨부 이미지" 
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        </div>
                      )}
                      <p>{card.content}</p>
                    </>
                  )}
                </div>

                {/* Footer (Date & Comment Icon) */}
                <div className="card-footer">
                  <span style={{ fontSize: "0.75rem", opacity: 0.6 }}>
                    {new Date(card.created_at).toLocaleDateString()}
                  </span>
                  {!isPrivateCard && (
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.8rem", opacity: 0.7 }}>
                        <MessageSquare size={14} />
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* FLOATING ACTION BUTTON */}
      <button 
        onClick={() => setIsWriteModalOpen(true)}
        className="fab-button"
      >
        <Plus size={28} />
      </button>

      {/* 1. WRITE CARD MODAL */}
      {isWriteModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{
            background: "rgba(255, 255, 255, 0.95)",
            border: "1px solid rgba(255,255,255,0.6)",
            maxHeight: "90vh",
            overflowY: "auto"
          }}>
            <button 
              className="modal-close" 
              onClick={() => setIsWriteModalOpen(false)}
              style={{ position: "absolute", top: "20px", right: "20px", border: "none", background: "transparent", cursor: "pointer", color: "#64748b" }}
            >
              <X size={20} />
            </button>

            <h2 style={{ fontSize: "1.4rem", fontWeight: 800, marginBottom: "20px", color: "#1e293b" }}>방명록 카드 쓰기</h2>

            <form onSubmit={handleSubmitCard}>
              <div className="form-group">
                <label>보내는 이 (닉네임)</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="예: 21학번 민호"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={10}
                  required
                />
              </div>

              <div className="form-group">
                <label>카드 배경색상</label>
                <div style={{ display: "flex", gap: "8px" }}>
                  {[
                    { id: "card-pink", color: "var(--color-pink)" },
                    { id: "card-mint", color: "var(--color-mint)" },
                    { id: "card-yellow", color: "var(--color-yellow)" },
                    { id: "card-blue", color: "var(--color-blue)" },
                    { id: "card-glass", color: "rgba(200, 200, 200, 0.2)", isGlass: true }
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setBgColor(c.id)}
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "50%",
                        background: c.color,
                        border: bgColor === c.id ? "3px solid #3b82f6" : "1px solid rgba(0,0,0,0.15)",
                        cursor: "pointer",
                        boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
                        backdropFilter: c.isGlass ? "blur(4px)" : "none"
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>메시지 본문</label>
                <textarea 
                  className="form-input" 
                  placeholder="따뜻한 마음이나 재미있는 에피소드를 적어주세요 (최대 500자)"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  maxLength={500}
                  style={{ minHeight: "120px", resize: "vertical" }}
                  required
                />
              </div>

              <div className="form-group">
                <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                  <ImageIcon size={16} />
                  이미지 첨부 (선택)
                </label>
                <input 
                  type="file" 
                  accept="image/*" 
                  ref={imageInputRef}
                  onChange={handleImageChange}
                  style={{ display: "none" }}
                />
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="btn-primary"
                  style={{ background: "rgba(0,0,0,0.05)", color: "#1e293b", padding: "8px 12px", border: "1px solid rgba(0,0,0,0.1)" }}
                >
                  파일 선택
                </button>
                {imageUrl && (
                  <div style={{ marginTop: "12px", position: "relative", width: "100px", height: "100px", borderRadius: "10px", overflow: "hidden" }}>
                    <img src={imageUrl} alt="첨부 미리보기" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <button 
                      type="button"
                      onClick={() => { setImageFile(null); setImageUrl(""); }}
                      style={{ position: "absolute", top: "4px", right: "4px", background: "rgba(0,0,0,0.5)", color: "white", border: "none", borderRadius: "50%", cursor: "pointer", padding: "2px" }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>

              <div className="form-group" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <input 
                  type="checkbox" 
                  id="private-check" 
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  style={{ width: "16px", height: "16px", cursor: "pointer" }}
                />
                <label htmlFor="private-check" style={{ margin: 0, cursor: "pointer" }}>
                  비밀글로 등록하기
                </label>
              </div>

              <div className="form-group">
                <label>카드 비밀번호 (4자리 숫자)</label>
                <input 
                  type="password" 
                  className="form-input" 
                  placeholder="숫자 4자리 입력"
                  value={cardPassword}
                  onChange={(e) => setCardPassword(e.target.value)}
                  maxLength={4}
                  required
                />
                <span style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "4px", display: "block" }}>
                  * 카드 삭제 시 사용됩니다.
                </span>
              </div>

              {writeError && (
                <div style={{ color: "#ef4444", fontSize: "0.85rem", fontWeight: 600, marginBottom: "16px" }}>
                  {writeError}
                </div>
              )}

              <button type="submit" className="btn-primary" style={{ width: "100%", padding: "14px" }}>
                등록하기
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. CARD DETAIL & COMMENTS MODAL */}
      {isDetailModalOpen && selectedCard && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{
            background: "rgba(255, 255, 255, 0.95)",
            border: "1px solid rgba(255,255,255,0.6)",
            maxWidth: "600px",
            maxHeight: "90vh",
            overflowY: "auto"
          }}>
            <button 
              className="modal-close" 
              onClick={() => { setIsDetailModalOpen(false); setSelectedCard(null); }}
              style={{ position: "absolute", top: "20px", right: "20px", border: "none", background: "transparent", cursor: "pointer", color: "#64748b" }}
            >
              <X size={20} />
            </button>

            {/* Card contents detail view */}
            <div style={{
              padding: "24px",
              borderRadius: "16px",
              background: selectedCard.bg_color.includes("glass") ? "rgba(0,0,0,0.03)" : `var(--${selectedCard.bg_color.replace("card-", "color-")})`,
              color: "#1e293b",
              border: "1px solid rgba(0,0,0,0.05)",
              marginBottom: "24px",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600, marginBottom: "12px", opacity: 0.8 }}>
                <span>From. {selectedCard.author_nickname}</span>
                <div style={{ display: "flex", gap: "8px" }}>
                  {selectedCard.is_private && <Lock size={16} />}
                  <button 
                    onClick={() => handleDeleteCard(selectedCard)}
                    style={{ background: "transparent", border: "none", cursor: "pointer", color: "#ef4444" }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              {selectedCard.image_url && (
                <div style={{ width: "100%", maxHeight: "250px", borderRadius: "10px", overflow: "hidden", marginBottom: "16px" }}>
                  <img src={selectedCard.image_url} alt="카드 이미지" style={{ width: "100%", height: "auto", display: "block" }} />
                </div>
              )}
              
              <p style={{ fontSize: "1.1rem", lineHeight: "1.6", whiteSpace: "pre-wrap" }}>
                {selectedCard.content}
              </p>
            </div>

            {/* Reactions section */}
            <div style={{ display: "flex", gap: "10px", marginBottom: "24px", flexWrap: "wrap" }}>
              {[
                { type: "heart", icon: "❤️" },
                { type: "party", icon: "🎉" },
                { type: "sad", icon: "😢" },
                { type: "thumbs_up", icon: "👍" }
              ].map((emoji) => (
                <button
                  key={emoji.type}
                  onClick={() => handleToggleReaction(emoji.type)}
                  className="reaction-badge"
                  style={{
                    fontSize: "0.95rem",
                    padding: "8px 16px",
                    background: "rgba(0,0,0,0.04)",
                    border: "1px solid rgba(0,0,0,0.05)",
                    cursor: "pointer"
                  }}
                >
                  <span>{emoji.icon}</span>
                  <span>{reactions[emoji.type] || 0}</span>
                </button>
              ))}
            </div>

            {/* Comments thread list */}
            <h3 style={{ fontSize: "1.05rem", fontWeight: 700, borderTop: "1px solid rgba(0,0,0,0.05)", paddingTop: "20px", marginBottom: "12px", color: "#1e293b" }}>
              댓글 ({comments.length})
            </h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "24px" }}>
              {comments.length === 0 ? (
                <p style={{ fontSize: "0.85rem", opacity: 0.6 }}>아직 달린 댓글이 없습니다. 첫 댓글을 남겨보세요!</p>
              ) : (
                comments.map((comment) => (
                  <div 
                    key={comment.id}
                    style={{
                      background: "rgba(0,0,0,0.02)",
                      padding: "12px 16px",
                      borderRadius: "10px",
                      border: "1px solid rgba(0,0,0,0.03)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start"
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "4px" }}>
                        <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#1e293b" }}>{comment.author_nickname}</span>
                        <span style={{ fontSize: "0.7rem", opacity: 0.5 }}>{new Date(comment.created_at).toLocaleDateString()}</span>
                      </div>
                      <p style={{ fontSize: "0.9rem", color: "#334155" }}>{comment.content}</p>
                    </div>

                    <button
                      onClick={async () => {
                        const pass = prompt("댓글 작성 시 설정한 비밀번호 4자리를 입력하세요:");
                        if (pass) {
                          const success = await dbAdapter.deleteComment(comment.id, pass);
                          if (success) {
                            alert("댓글이 삭제되었습니다.");
                            const updatedComments = await dbAdapter.getComments(selectedCard.id);
                            setComments(updatedComments);
                          } else {
                            alert("비밀번호가 틀렸습니다.");
                          }
                        }
                      }}
                      style={{ background: "transparent", border: "none", cursor: "pointer", color: "#ef4444", padding: "2px" }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Comment Form */}
            <form onSubmit={handleSubmitComment} style={{
              background: "rgba(0,0,0,0.02)",
              padding: "16px",
              borderRadius: "12px",
              border: "1px solid rgba(0,0,0,0.05)"
            }}>
              <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="작성자" 
                  value={commentNickname}
                  onChange={(e) => setCommentNickname(e.target.value)}
                  maxLength={10}
                  style={{ width: "50%", fontSize: "0.85rem", padding: "8px 12px" }}
                  required
                />
                <input 
                  type="password" 
                  className="form-input" 
                  placeholder="비밀번호(4자리)" 
                  value={commentPassword}
                  onChange={(e) => setCommentPassword(e.target.value)}
                  maxLength={4}
                  style={{ width: "50%", fontSize: "0.85rem", padding: "8px 12px" }}
                  required
                />
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="댓글 입력 (최대 100자)" 
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  maxLength={100}
                  style={{ flexGrow: 1, fontSize: "0.85rem", padding: "8px 12px" }}
                  required
                />
                <button type="submit" className="btn-primary" style={{ padding: "8px 16px", fontSize: "0.85rem" }}>
                  등록
                </button>
              </div>
              {commentError && (
                <div style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "8px", fontWeight: 600 }}>
                  {commentError}
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* 3. ADMIN SETTINGS MODAL */}
      {isAdminModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{
            background: "rgba(255, 255, 255, 0.95)",
            border: "1px solid rgba(255,255,255,0.6)"
          }}>
            <button 
              className="modal-close" 
              onClick={() => setIsAdminModalOpen(false)}
              style={{ position: "absolute", top: "20px", right: "20px", border: "none", background: "transparent", cursor: "pointer", color: "#64748b" }}
            >
              <X size={20} />
            </button>

            <h2 style={{ fontSize: "1.3rem", fontWeight: 800, marginBottom: "20px", color: "#1e293b" }}>방명록 관리자 권한 인증</h2>

            {isAdminMode ? (
              <div>
                <p style={{ fontSize: "0.95rem", marginBottom: "20px" }}>이미 관리자 권한 인증이 완료되었습니다.</p>
                <button 
                  onClick={() => { setIsAdminMode(false); setIsAdminModalOpen(false); alert("관리자 모드가 해제되었습니다."); }}
                  className="btn-primary" 
                  style={{ background: "#ef4444", width: "100%" }}
                >
                  관리자 모드 해제
                </button>
              </div>
            ) : (
              <form onSubmit={handleVerifyAdmin}>
                <div className="form-group">
                  <label>스페이스 개설 비밀번호</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    placeholder="스페이스 개설 시 지정한 비밀번호"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    required
                  />
                </div>

                {adminError && (
                  <div style={{ color: "#ef4444", fontSize: "0.85rem", fontWeight: 600, marginBottom: "16px" }}>
                    {adminError}
                  </div>
                )}

                <button type="submit" className="btn-primary" style={{ width: "100%", padding: "12px" }}>
                  인증하기
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
