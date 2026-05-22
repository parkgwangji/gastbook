"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { dbAdapter } from "@/lib/dbAdapter";
import { Sparkles, ArrowRight, X, Palette, BookOpen } from "lucide-react";

export default function Home() {
  const router = useRouter();
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Space creation form states
  const [title, setTitle] = useState("");
  const [password, setPassword] = useState("");
  const [theme, setTheme] = useState("classic");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Track mouse coordinates for the Spotlight effect
  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleCreateSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("방명록 제목을 입력해주세요.");
      return;
    }
    if (password.length < 4) {
      setErrorMsg("비밀번호는 4자리 이상 입력해주세요.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      const space = await dbAdapter.createSpace(title, password, theme);
      setIsModalOpen(false);
      router.push(`/space/${space.id}`);
    } catch (err: any) {
      setErrorMsg(err.message || "스페이스 개설 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main 
      className="spotlight-hero" 
      onMouseMove={handleMouseMove}
      style={{
        background: `radial-gradient(circle 600px at ${mousePos.x}px ${mousePos.y}px, rgba(99, 102, 241, 0.15), transparent 80%), 
                    radial-gradient(circle 800px at ${mousePos.x + 200}px ${mousePos.y - 200}px, rgba(168, 85, 247, 0.1), transparent 70%),
                    var(--bg-classic)`,
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {/* Decorative Blur Spheres */}
      <div style={{
        position: "absolute",
        top: "20%",
        left: "15%",
        width: "300px",
        height: "300px",
        borderRadius: "50%",
        background: "rgba(147, 197, 253, 0.3)",
        filter: "blur(80px)",
        pointerEvents: "none",
        zIndex: 0
      }} />
      <div style={{
        position: "absolute",
        bottom: "20%",
        right: "15%",
        width: "350px",
        height: "350px",
        borderRadius: "50%",
        background: "rgba(233, 213, 255, 0.25)",
        filter: "blur(100px)",
        pointerEvents: "none",
        zIndex: 0
      }} />

      {/* Main Container */}
      <div className="glass-panel" style={{
        padding: "60px 40px",
        maxWidth: "680px",
        width: "90%",
        textAlign: "center",
        zIndex: 1,
        border: "1px solid rgba(255, 255, 255, 0.4)",
        boxShadow: "0 20px 50px rgba(0, 0, 0, 0.1)",
      }}>
        {/* Logo Badge */}
        <div style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          background: "rgba(255, 255, 255, 0.6)",
          padding: "8px 16px",
          borderRadius: "30px",
          fontSize: "0.85rem",
          fontWeight: 700,
          color: "#4f46e5",
          marginBottom: "24px",
          border: "1px solid rgba(79, 70, 229, 0.2)"
        }}>
          <Sparkles size={14} />
          대학생을 위한 디지털 롤링페이퍼
        </div>

        <h1 style={{
          fontSize: "3.2rem",
          fontWeight: 800,
          background: "linear-gradient(to right, #1e293b, #4f46e5, #7c3aed)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          letterSpacing: "-0.03em",
          lineHeight: 1.15,
          marginBottom: "16px"
        }}>
          블리고 <span style={{ fontFamily: "var(--font-hand)", WebkitTextFillColor: "initial", color: "#6366f1", fontSize: "3.5rem" }}>Bligo</span>
        </h1>

        <p style={{
          fontSize: "1.15rem",
          lineHeight: "1.6",
          color: "#475569",
          marginBottom: "36px",
          fontWeight: 500,
        }}>
          종강 총회, 축제 주막, 학과 MT, 졸업식까지!<br />
          소중한 학과 생활의 추억을 실시간 카드형 방명록에 담고 평생 소장해 보세요.
        </p>

        <button 
          onClick={() => setIsModalOpen(true)}
          className="btn-primary" 
          style={{
            fontSize: "1.1rem",
            padding: "16px 32px",
            boxShadow: "0 10px 25px rgba(99, 102, 241, 0.35)",
            background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)"
          }}
        >
          학과 방명록 개설하기
          <ArrowRight size={18} />
        </button>
      </div>

      {/* Footer */}
      <footer style={{
        marginTop: "40px",
        fontSize: "0.8rem",
        color: "#64748b",
        fontWeight: 600,
        zIndex: 1
      }}>
        © 2026 블리고. Designed for Future Developers.
      </footer>

      {/* CREATION MODAL OVERLAY */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{
            background: "rgba(255, 255, 255, 0.95)",
            border: "1px solid rgba(255, 255, 255, 0.6)",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          }}>
            <button 
              className="modal-close" 
              onClick={() => setIsModalOpen(false)}
              style={{
                position: "absolute",
                top: "20px",
                right: "20px",
                border: "none",
                background: "transparent",
                cursor: "pointer",
                color: "#64748b"
              }}
            >
              <X size={20} />
            </button>

            <h2 style={{
              fontSize: "1.5rem",
              fontWeight: 800,
              color: "#1e293b",
              marginBottom: "24px",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}>
              <BookOpen className="text-indigo-600" />
              방명록 공간 만들기
            </h2>

            <form onSubmit={handleCreateSpace}>
              <div className="form-group">
                <label>방명록 보드 이름</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="예: 컴퓨터공학과 21학번 종강 방명록"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={40}
                  required
                />
              </div>

              <div className="form-group">
                <label>스페이스 관리용 비밀번호</label>
                <input 
                  type="password" 
                  className="form-input" 
                  placeholder="영문, 숫자 4자리 이상"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <span style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "4px", display: "block" }}>
                  * 스페이스 삭제 및 설정 변경 시 사용됩니다.
                </span>
              </div>

              <div className="form-group">
                <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Palette size={16} />
                  보드 배경 테마 설정
                </label>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                  marginTop: "8px"
                }}>
                  {[
                    { id: "classic", name: "클래식 파스텔", color: "linear-gradient(135deg, #f5f7fa, #c3cfe2)" },
                    { id: "night", name: "심야 밤하늘", color: "linear-gradient(135deg, #0f172a, #1e1b4b)" },
                    { id: "blackboard", name: "칠판 감성", color: "#1e3a2f" },
                    { id: "wood", name: "나무 판넬", color: "#854d0e" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      style={{
                        padding: "12px",
                        borderRadius: "10px",
                        border: theme === t.id ? "3px solid #4f46e5" : "1px solid rgba(0,0,0,0.1)",
                        background: "white",
                        textAlign: "left",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                        transition: "all 0.2s"
                      }}
                    >
                      <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#1e293b" }}>{t.name}</span>
                      <div style={{
                        height: "16px",
                        width: "100%",
                        borderRadius: "4px",
                        background: t.color
                      }} />
                    </button>
                  ))}
                </div>
              </div>

              {errorMsg && (
                <div style={{
                  color: "#ef4444",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  marginBottom: "16px",
                  textAlign: "left"
                }}>
                  {errorMsg}
                </div>
              )}

              <button 
                type="submit" 
                className="btn-primary" 
                style={{ width: "100%", padding: "14px" }}
                disabled={isLoading}
              >
                {isLoading ? "개설하는 중..." : "개설 완료"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
