import { Lock, RotateCcw } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { DEFAULT_PASSWORD } from "../lib/seed";
import { isHeadquartersData, useStore } from "../lib/store";

const demoUsers = [
  "hq-owner@vietorder.local",
  "hq-manager@vietorder.local",
  "hq-staff@vietorder.local",
  "hq-kitchen@vietorder.local",
];

export function LoginPage() {
  const { branches, currentUser, data, login, resetDemoData, selectedBranchId, selectBranch } = useStore();
  const activeBranches = branches.filter((branch) => branch.isActive);
  const isHeadquarters = isHeadquartersData(data);
  const userOptions = data.users.filter((user) => user.isActive && (isHeadquarters || !user.email.toLowerCase().startsWith("hq-")));
  const [email, setEmail] = useState(userOptions[0]?.email || demoUsers[0]);
  const [password, setPassword] = useState(DEFAULT_PASSWORD);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    setEmail((current) => userOptions.some((user) => user.email === current) ? current : userOptions[0]?.email || demoUsers[0]);
  }, [selectedBranchId, userOptions]);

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
    const signedInUser = userOptions.find((user) => user.email === email);
    navigate(signedInUser?.role === "KITCHEN" ? "/kitchen" : "/pos");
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
            門市
            <select value={selectedBranchId} onChange={(event) => selectBranch(event.target.value)}>
              {activeBranches.map((branch) => (
                <option key={branch.id} value={branch.id}>{branch.code} · {branch.name}</option>
              ))}
            </select>
          </label>
          <label>
            帳號
            <select value={email} onChange={(event) => setEmail(event.target.value)}>
              {userOptions.map((user) => (
                <option key={user.id} value={user.email}>{user.name} · {user.email}</option>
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
