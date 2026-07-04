import { Lock, RotateCcw } from "lucide-react";
import { FormEvent, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { DEFAULT_PASSWORD } from "../lib/seed";
import { useStore } from "../lib/store";

const demoUsers = [
  "owner@vietorder.local",
  "manager@vietorder.local",
  "staff@vietorder.local",
  "kitchen@vietorder.local",
];

export function LoginPage() {
  const { currentUser, login, resetDemoData } = useStore();
  const [email, setEmail] = useState(demoUsers[0]);
  const [password, setPassword] = useState(DEFAULT_PASSWORD);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  if (currentUser) return <Navigate to={currentUser.role === "KITCHEN" ? "/kitchen" : "/pos"} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const ok = await login(email, password);
      if (!ok) {
        setError("登入失敗，請確認帳號與密碼。");
        return;
      }
    } catch {
      setError("登入失敗，請重新整理後再試一次。");
      return;
    }
    navigate(email.startsWith("kitchen") ? "/kitchen" : "/pos");
  }

  return (
    <main className="login-page">
      <section className="login-panel">
        <div className="login-visual">
          <img src="https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=900&q=80" alt="越式餐點" />
        </div>
        <form className="login-form" onSubmit={submit}>
          <span className="eyebrow">VietOrder Web POS</span>
          <h1>餐廳行動點餐系統</h1>
          <label>
            帳號
            <select value={email} onChange={(event) => setEmail(event.target.value)}>
              {demoUsers.map((user) => (
                <option key={user}>{user}</option>
              ))}
            </select>
          </label>
          <label>
            密碼
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="primary-button" type="submit">
            <Lock size={18} />
            登入
          </button>
          <button className="ghost-button" type="button" onClick={resetDemoData}>
            <RotateCcw size={18} />
            重置示範資料
          </button>
          <p className="muted">預設密碼：{DEFAULT_PASSWORD}</p>
        </form>
      </section>
    </main>
  );
}
