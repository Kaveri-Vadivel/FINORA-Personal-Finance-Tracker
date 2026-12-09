import { useState } from "react";
import {
  Wallet,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  TrendingUp,
} from "lucide-react";

import { loginUser, registerUser } from "./api";

function Auth({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isLogin && form.name.trim().length < 2) {
      setError("Please enter your name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = isLogin
        ? await loginUser({
            email: form.email,
            password: form.password,
          })
        : await registerUser({
            name: form.name.trim(),
            email: form.email,
            password: form.password,
          });

      localStorage.setItem("finoraToken", response.token);
      localStorage.setItem("finoraUser", JSON.stringify(response.user));

      onLogin(response.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    setError("");
    setShowPassword(false);
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <div className="auth-brand-icon">
            <Wallet size={25} />
          </div>
          <span>FINORA</span>
        </div>

        <div className="auth-hero">
          <div className="auth-tagline">
            <TrendingUp size={16} />
            YOUR MONEY, YOUR FUTURE
          </div>

          <h1>
            Take control of
            <br />
            your <span>financial</span>
            <br />
            journey.
          </h1>

          <p>
            Understand your spending, track your progress,
            and make smarter financial decisions every day.
          </p>

          <div className="auth-feature-card">
            <div className="auth-feature-icon">
              <TrendingUp size={22} />
            </div>
            <div>
              <strong>Financial clarity starts here.</strong>
              <p>Every transaction brings you closer to your goals.</p>
            </div>
          </div>
        </div>

        <div className="auth-footer">
          © 2026 FINORA. Take control of your money.
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-form-container">
          <div className="auth-mobile-brand">
            <Wallet size={23} />
            FINORA
          </div>

          <div className="auth-heading">
            <span className="auth-eyebrow">
              {isLogin ? "WELCOME BACK" : "GET STARTED"}
            </span>

            <h2>
              {isLogin ? "Welcome back!" : "Create your account"}
            </h2>

            <p>
              {isLogin
                ? "Enter your details to access your dashboard."
                : "Start your journey towards better money management."}
            </p>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={isLogin ? "active" : ""}
              onClick={() => {
                setIsLogin(true);
                setError("");
              }}
            >
              Sign In
            </button>

            <button
              type="button"
              className={!isLogin ? "active" : ""}
              onClick={() => {
                setIsLogin(false);
                setError("");
              }}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <div className="auth-field">
                <label>Full Name</label>
                <div className="auth-input-wrapper">
                  <User size={18} />
                  <input
                    type="text"
                    name="name"
                    placeholder="Enter your name"
                    value={form.name}
                    onChange={handleChange}
                    autoComplete="name"
                    required
                  />
                </div>
              </div>
            )}

            <div className="auth-field">
              <label>Email Address</label>
              <div className="auth-input-wrapper">
                <Mail size={18} />
                <input
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="auth-field">
              <label>Password</label>
              <div className="auth-input-wrapper">
                <Lock size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  required
                  minLength={8}
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : isLogin
                ? "Sign In"
                : "Create Account"}

              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="auth-switch">
            {isLogin ? "Don't have an account?" : "Already have an account?"}

            <button type="button" onClick={switchMode}>
              {isLogin ? "Sign Up" : "Sign In"}
            </button>
          </div>

          <div className="auth-security">
            <Lock size={14} />
            Your account is protected with secure authentication.
          </div>
        </div>
      </div>
    </div>
  );
}

export default Auth;