import React, { useEffect, useState } from "react";
import {
    X,
    Mail,
    User,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Loader2,
    ShieldCheck,
    LogOut,
    AlertCircle,
    Phone,
    Lock,
    Eye,
    EyeOff,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { UserAccount } from "../types/event";
import { useAuth } from "../../../shared/auth/AuthContext";
import { IktaraaLogo } from "./IktaraaLogo";

import {
    registerReader,
    resendReaderOTP,
    loginReader,
    verifyReaderOTP,
    requestReaderPasswordReset,
    verifyReaderPasswordResetOTP,
    confirmReaderPasswordReset,
} from "../../blog/services/blogApi";

/* ─────────────────────────────────────────────────────────────
 * Types & constants
 * ───────────────────────────────────────────────────────────── */

interface LoginModalProps {
    currentUser: UserAccount | null;
    onClose: () => void;
    onLogin: (user: UserAccount) => void;
    onLogout: () => void;
    initialMode?: "login" | "signup";
    /** Kept temporarily for compatibility with existing callers; authentication is always for a normal account. */
    initialRole?: "host" | "attendee";
    /**
     * Optional. Called after a successful sign in or email verification
     * (e.g. navigate to the profile page). Falls back to onClose.
     */
    onAuthSuccess?: () => void;
}

type ModalMode = "login" | "signup";
type ModalStep = "details" | "otp";
type ForgotStep = "email" | "otp" | "password" | "success" | null;

/** Shared input look (16px on mobile so iOS does not zoom on focus). */
const INPUT_BASE =
    "w-full rounded-xl border border-neutral-200 bg-white text-base sm:text-sm text-neutral-800 placeholder:text-neutral-400 outline-none transition-colors hover:border-neutral-300 focus:border-[#E34060]";

/* ─────────────────────────────────────────────────────────────
 * Presentational building blocks
 * (defined outside LoginModal so inputs never lose focus on re-render)
 * ───────────────────────────────────────────────────────────── */

/** Bottom sheet on mobile, centered card on desktop. */
const ModalFrame: React.FC<{
    onClose: () => void;
    children: React.ReactNode;
}> = ({ onClose, children }) => {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKeyDown);

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0E0B2B]/60 sm:items-center sm:p-4"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                className="flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:max-h-[90dvh] sm:max-w-[440px] sm:rounded-3xl"
            >
                {children}
            </div>
        </div>
    );
};

/** Compact brand header with logo, close button, title and subtitle. */
const ModalHeader: React.FC<{
    title: string;
    subtitle: string;
    onClose: () => void;
}> = ({ title, subtitle, onClose }) => (
    <div className="relative shrink-0 bg-[#231E59] px-5 pb-5 pt-5 text-center text-white sm:px-7 sm:pb-6 sm:pt-6">
        <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
            <X size={20} />
        </button>

        <div className="mb-4 flex justify-center">
            <IktaraaLogo variant="light" />
        </div>

        <h2 className="text-xl font-bold leading-tight sm:text-2xl">{title}</h2>
        <p className="mx-auto mt-1.5 max-w-xs text-[13px] leading-relaxed text-white/70 sm:text-sm">
            {subtitle}
        </p>
    </div>
);

/** Thin segmented progress bar (replaces the old numbered stepper). */
const StepProgress: React.FC<{ total: number; current: number }> = ({
    total,
    current,
}) => (
    <div className="mb-5">
        <div className="flex gap-1.5">
            {Array.from({ length: total }).map((_, i) => (
                <span
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                        i <= current ? "bg-[#E34060]" : "bg-neutral-200"
                    }`}
                />
            ))}
        </div>
        <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            Step {Math.min(current + 1, total)} of {total}
        </p>
    </div>
);

/** Labelled text input with a leading icon. */
const TextField: React.FC<
    React.InputHTMLAttributes<HTMLInputElement> & {
        label: string;
        icon: LucideIcon;
    }
> = ({ label, icon: Icon, className = "", ...inputProps }) => (
    <label className="block">
        <span className="mb-1.5 block text-[13px] font-semibold text-neutral-700">
            {label}
        </span>
        <span className="relative block">
            <Icon
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
            />
            <input
                {...inputProps}
                className={`${INPUT_BASE} h-12 pl-10 pr-4 sm:h-11 ${className}`}
            />
        </span>
    </label>
);

/** Password input with a show / hide toggle. */
const PasswordField: React.FC<
    Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & {
        label: string;
    }
> = ({ label, className = "", ...inputProps }) => {
    const [visible, setVisible] = useState(false);

    return (
        <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold text-neutral-700">
                {label}
            </span>
            <span className="relative block">
                <Lock
                    size={17}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <input
                    {...inputProps}
                    type={visible ? "text" : "password"}
                    className={`${INPUT_BASE} h-12 pl-10 pr-11 sm:h-11 ${className}`}
                />
                <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    aria-label={visible ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:text-[#231E59]"
                >
                    {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
            </span>
        </label>
    );
};

const ErrorNote: React.FC<{ message: string }> = ({ message }) => (
    <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 p-3 text-[13px] text-red-700"
    >
        <AlertCircle size={16} className="mt-0.5 shrink-0" />
        <span>{message}</span>
    </div>
);

const InfoNote: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="flex items-start gap-2.5 rounded-xl border border-[#231E59]/10 bg-[#231E59]/5 p-3 text-[13px] leading-relaxed text-[#231E59]">
        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#23A2B3]" />
        <div>{children}</div>
    </div>
);

const PrimaryButton: React.FC<
    React.ButtonHTMLAttributes<HTMLButtonElement> & {
        loading?: boolean;
        loadingText?: string;
    }
> = ({ loading, loadingText = "Please wait...", children, disabled, ...props }) => (
    <button
        {...props}
        disabled={disabled || loading}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E34060] text-sm font-semibold text-white transition-colors hover:bg-[#cf3452] active:bg-[#bb2e4a] disabled:cursor-not-allowed disabled:opacity-60 sm:h-11"
    >
        {loading ? (
            <>
                <Loader2 size={17} className="animate-spin" />
                {loadingText}
            </>
        ) : (
            children
        )}
    </button>
);

const SecondaryButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
    children,
    ...props
}) => (
    <button
        {...props}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold text-[#231E59] transition-colors hover:border-[#E34060]/50 hover:text-[#E34060] disabled:cursor-not-allowed disabled:opacity-60 sm:h-11"
    >
        {children}
    </button>
);

const TextButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
    children,
    ...props
}) => (
    <button
        {...props}
        className="flex w-full items-center justify-center gap-2 py-1 text-sm font-medium text-neutral-500 transition-colors hover:text-[#231E59]"
    >
        {children}
    </button>
);

/** Centered icon + title + text + action ("completed", "under review", etc.). */
const StatusPanel: React.FC<{
    tone: "success" | "pending";
    title: string;
    text: React.ReactNode;
    actionLabel: string;
    onAction: () => void;
}> = ({ tone, title, text, actionLabel, onAction }) => (
    <div className="py-2 text-center">
        <div
            className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${
                tone === "success"
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-amber-50 text-amber-600"
            }`}
        >
            {tone === "success" ? <CheckCircle2 size={30} /> : <ShieldCheck size={28} />}
        </div>

        <h3 className="text-lg font-bold text-[#231E59]">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-neutral-500">{text}</p>

        <div className="mt-6">
            <PrimaryButton type="button" onClick={onAction}>
                {actionLabel}
                <ArrowRight size={16} />
            </PrimaryButton>
        </div>
    </div>
);

/* ─────────────────────────────────────────────────────────────
 * Header copy per step
 * ───────────────────────────────────────────────────────────── */

const getHeaderCopy = (step: ModalStep, mode: ModalMode) => {
    if (step === "otp") {
        return {
            title: "Verify your email",
            subtitle: "Enter the six-digit code we sent to your email address.",
        };
    }

    return {
        title: mode === "login" ? "Welcome back" : "Create your account",
        subtitle: "Discover, book and experience cultural events with Iktaraa.",
    };
};

/* ─────────────────────────────────────────────────────────────
 * Main component
 * ───────────────────────────────────────────────────────────── */

const LoginModal: React.FC<LoginModalProps> = ({
    currentUser,
    onClose,
    onLogout,
    initialMode = "login",
    onAuthSuccess,
}) => {
    const { login } = useAuth();

    /* ── State ── */
    const [mode, setMode] = useState<ModalMode>(initialMode);
    const [step, setStep] = useState<ModalStep>("details");

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [mobileNumber, setMobileNumber] = useState("");
    const [password, setPassword] = useState("");
    const [passwordConfirm, setPasswordConfirm] = useState("");
    const [otp, setOtp] = useState("");

    const [forgotPasswordStep, setForgotPasswordStep] = useState<ForgotStep>(null);
    const [resetOTP, setResetOTP] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [newPasswordConfirm, setNewPasswordConfirm] = useState("");

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    /* ── Helpers ── */
    const getErrorMessage = (err: unknown) => {
        if (err instanceof Error) return err.message;
        return "Something went wrong. Please try again.";
    };

    const clearFeedback = () => {
        setError("");
        setMessage("");
    };

    /** After a successful sign in / verification: go where the parent wants (e.g. profile page). */
    const finishAuth = () => {
        if (onAuthSuccess) {
            onAuthSuccess();
        } else {
            onClose();
        }
    };

    /* ── Handlers (API calls unchanged) ── */

    const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        clearFeedback();

        if (!email.trim()) {
            setError("Please enter your email address.");
            return;
        }

        setLoading(true);

        try {
            if (mode === "signup") {
                if (!name.trim()) {
                    setError("Please enter your full name.");
                    return;
                }

                if (!mobileNumber.trim()) {
                    setError("Please enter your mobile number.");
                    return;
                }

                if (!password) {
                    setError("Please enter a password.");
                    return;
                }

                if (password !== passwordConfirm) {
                    setError("Passwords do not match.");
                    return;
                }

                await registerReader(
                    name.trim(),
                    email.trim(),
                    mobileNumber.trim(),
                    password,
                    passwordConfirm
                );

                setMessage(
                    "Your account has been created. We have sent a verification code to your email."
                );

                setStep("otp");
            }
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordLogin = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        clearFeedback();

        if (!email.trim()) {
            setError("Please enter your email address.");
            return;
        }

        if (!password) {
            setError("Please enter your password.");
            return;
        }

        setLoading(true);

        try {
            const response = await loginReader(email.trim(), password, "events");

            // The API helper has already stored the shared Django token.
            login(response.reader);

            finishAuth();
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordResetRequest = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();
        clearFeedback();

        if (!email.trim()) {
            setError("Please enter your registered email address.");
            return;
        }

        setLoading(true);

        try {
            const response = await requestReaderPasswordReset(email);
            setForgotPasswordStep("otp");
            setMessage(response.detail);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordResetVerify = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();
        clearFeedback();

        if (!/^\d{6}$/.test(resetOTP.trim())) {
            setError("Please enter a valid six-digit OTP.");
            return;
        }

        setLoading(true);

        try {
            const response = await verifyReaderPasswordResetOTP(email, resetOTP);
            setForgotPasswordStep("password");
            setMessage(response.detail);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordResetConfirm = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();
        clearFeedback();

        if (!newPassword || !newPasswordConfirm) {
            setError("Please enter and confirm your new password.");
            return;
        }

        if (newPassword !== newPasswordConfirm) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            const response = await confirmReaderPasswordReset(
                email,
                resetOTP,
                newPassword,
                newPasswordConfirm
            );

            setForgotPasswordStep("success");
            setMessage(response.detail);

            setPassword("");
            setResetOTP("");
            setNewPassword("");
            setNewPasswordConfirm("");
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handleResendResetCode = async () => {
        clearFeedback();
        setLoading(true);

        try {
            const response = await requestReaderPasswordReset(email);
            setMessage(response.detail);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handleResendOTP = async () => {
        clearFeedback();
        setLoading(true);

        try {
            const response = await resendReaderOTP(email);
            setMessage(response.detail || "Verification code sent.");
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");

        if (!/^\d{6}$/.test(otp.trim())) {
            setError("Please enter the six-digit verification code.");
            return;
        }

        setLoading(true);

        try {
            const response = await verifyReaderOTP(email, otp, "events");

            // The API helper has already stored the Django token.
            login(response.reader);

            finishAuth();
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        clearFeedback();
        setStep("details");
        setOtp("");
    };

    const handleLogout = () => {
        onLogout();
        onClose();
    };

    const switchMode = (nextMode: ModalMode) => {
        setMode(nextMode);
        setStep("details");
        clearFeedback();
        setOtp("");
    };

    const exitForgotPassword = () => {
        setForgotPasswordStep(null);
        setMode("login");
        setStep("details");
        setPassword("");
        setResetOTP("");
        setNewPassword("");
        setNewPasswordConfirm("");
        clearFeedback();
    };

    /* ─────────────────────────────────────────────
     * View 1 — already signed in
     * ───────────────────────────────────────────── */
    if (currentUser) {
        const initial = (currentUser.name || currentUser.email || "?")
            .trim()
            .charAt(0)
            .toUpperCase();

        return (
            <ModalFrame onClose={onClose}>
                <ModalHeader
                    title={`Welcome, ${currentUser.name}`}
                    subtitle="You are signed in to your Iktaraa account."
                    onClose={onClose}
                />

                <div className="space-y-5 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7">
                    <div className="flex items-center gap-3.5">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E34060] text-lg font-black text-white">
                            {initial}
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#231E59]">
                                {currentUser.name}
                            </p>
                            <p className="truncate text-[13px] text-neutral-500">
                                {currentUser.email}
                            </p>
                        </div>
                        <span className="ml-auto shrink-0 rounded-full bg-[#231E59]/10 px-3 py-1 text-[11px] font-bold capitalize text-[#231E59]">
                            {currentUser.role}
                        </span>
                    </div>

                    <div className="space-y-2.5">
                        <PrimaryButton type="button" onClick={onClose}>
                            Continue
                            <ArrowRight size={16} />
                        </PrimaryButton>

                        <SecondaryButton type="button" onClick={handleLogout}>
                            <LogOut size={16} />
                            Sign out
                        </SecondaryButton>
                    </div>
                </div>
            </ModalFrame>
        );
    }

    /* ─────────────────────────────────────────────
     * View 2 — sign in / sign up / email verification
     * ───────────────────────────────────────────── */
    const headerCopy = getHeaderCopy(step, mode);

    const title =
        forgotPasswordStep === "email"
            ? "Forgot password?"
            : forgotPasswordStep === "otp"
            ? "Verify reset code"
            : forgotPasswordStep === "password"
            ? "Create new password"
            : forgotPasswordStep === "success"
            ? "Password updated"
            : headerCopy.title;

    const subtitle =
        forgotPasswordStep !== null
            ? "Securely recover access to your Iktaraa account."
            : headerCopy.subtitle;

    // Progress bar: only for the sign-up journey (Account → Verify).
    const showProgress = forgotPasswordStep === null && mode === "signup";
    const progressTotal = 2;
    const progressCurrent = step === "otp" ? 1 : 0;

    return (
        <ModalFrame onClose={onClose}>
            <ModalHeader title={title} subtitle={subtitle} onClose={onClose} />

            <div className="overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7">
                {showProgress && (
                    <StepProgress total={progressTotal} current={progressCurrent} />
                )}

                {/* ── Forgot password flow ── */}
                {forgotPasswordStep !== null && (
                    <div>
                        {forgotPasswordStep === "email" && (
                            <form onSubmit={handlePasswordResetRequest} className="space-y-4">
                                <p className="text-sm text-neutral-600">
                                    Enter your registered email address to receive a
                                    password-reset code.
                                </p>

                                <TextField
                                    label="Email address"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    icon={Mail}
                                    autoComplete="email"
                                    required
                                />

                                {error && <ErrorNote message={error} />}

                                <PrimaryButton
                                    type="submit"
                                    loading={loading}
                                    loadingText="Sending..."
                                >
                                    Send reset code
                                </PrimaryButton>

                                <TextButton type="button" onClick={exitForgotPassword}>
                                    <ArrowLeft size={16} />
                                    Back to sign in
                                </TextButton>
                            </form>
                        )}

                        {forgotPasswordStep === "otp" && (
                            <form onSubmit={handlePasswordResetVerify} className="space-y-4">
                                <p className="text-sm text-neutral-600">
                                    Enter the six-digit code sent to{" "}
                                    <strong className="break-all text-[#231E59]">{email}</strong>.
                                </p>

                                <TextField
                                    label="Verification code"
                                    value={resetOTP}
                                    onChange={(e) =>
                                        setResetOTP(e.target.value.replace(/\D/g, "").slice(0, 6))
                                    }
                                    placeholder="000000"
                                    icon={ShieldCheck}
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    required
                                />

                                {message && <InfoNote>{message}</InfoNote>}
                                {error && <ErrorNote message={error} />}

                                <PrimaryButton
                                    type="submit"
                                    loading={loading}
                                    loadingText="Verifying..."
                                >
                                    Verify code
                                </PrimaryButton>

                                <SecondaryButton
                                    type="button"
                                    disabled={loading}
                                    onClick={handleResendResetCode}
                                >
                                    Resend reset code
                                </SecondaryButton>

                                <TextButton
                                    type="button"
                                    onClick={() => {
                                        setForgotPasswordStep("email");
                                        setResetOTP("");
                                        clearFeedback();
                                    }}
                                >
                                    <ArrowLeft size={16} />
                                    Back
                                </TextButton>
                            </form>
                        )}

                        {forgotPasswordStep === "password" && (
                            <form onSubmit={handlePasswordResetConfirm} className="space-y-4">
                                <p className="text-sm text-neutral-600">
                                    Choose a new password for your account.
                                </p>

                                <PasswordField
                                    label="New password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Enter new password"
                                    autoComplete="new-password"
                                    required
                                />

                                <PasswordField
                                    label="Confirm new password"
                                    value={newPasswordConfirm}
                                    onChange={(e) => setNewPasswordConfirm(e.target.value)}
                                    placeholder="Confirm new password"
                                    autoComplete="new-password"
                                    required
                                />

                                {error && <ErrorNote message={error} />}

                                <PrimaryButton
                                    type="submit"
                                    loading={loading}
                                    loadingText="Updating..."
                                >
                                    Reset password
                                </PrimaryButton>

                                <TextButton
                                    type="button"
                                    onClick={() => {
                                        setForgotPasswordStep("otp");
                                        clearFeedback();
                                    }}
                                >
                                    <ArrowLeft size={16} />
                                    Back
                                </TextButton>
                            </form>
                        )}

                        {forgotPasswordStep === "success" && (
                            <StatusPanel
                                tone="success"
                                title="Password reset successful"
                                text="Your password has been updated. Please sign in again."
                                actionLabel="Back to sign in"
                                onAction={exitForgotPassword}
                            />
                        )}
                    </div>
                )}

                {/* ── Step: details (same for everyone) ── */}
                {step === "details" && forgotPasswordStep === null && (
                    <>
                        {/* Sign in / Create account switch */}
                        <div
                            role="tablist"
                            aria-label="Account"
                            className="mb-5 grid grid-cols-2 gap-2"
                        >
                            {(
                                [
                                    { id: "login", label: "Sign In" },
                                    { id: "signup", label: "Create Account" },
                                ] as { id: ModalMode; label: string }[]
                            ).map((tab) => {
                                const isActive = mode === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() => switchMode(tab.id)}
                                        className={`h-11 rounded-xl border text-[13px] font-semibold transition-colors ${
                                            isActive
                                                ? "border-[#E34060] bg-[#E34060] text-white"
                                                : "border-neutral-200 bg-white text-[#231E59] hover:border-[#E34060]/50 hover:text-[#E34060]"
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>

                        <form
                            onSubmit={mode === "login" ? handlePasswordLogin : handleRegister}
                            className="space-y-4"
                        >
                            {mode === "signup" && (
                                <>
                                    <TextField
                                        label="Full name"
                                        icon={User}
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Enter your full name"
                                        required
                                        autoComplete="name"
                                    />

                                    <TextField
                                        label="Mobile number"
                                        icon={Phone}
                                        type="tel"
                                        inputMode="tel"
                                        value={mobileNumber}
                                        onChange={(e) => setMobileNumber(e.target.value)}
                                        placeholder="Enter your mobile number"
                                        required
                                        autoComplete="tel"
                                    />
                                </>
                            )}

                            <TextField
                                label="Email address"
                                icon={Mail}
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                required
                                autoComplete="email"
                            />

                            <div>
                                <PasswordField
                                    label="Password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    required
                                    autoComplete={
                                        mode === "login" ? "current-password" : "new-password"
                                    }
                                />

                                {mode === "login" && (
                                    <div className="mt-2 flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setForgotPasswordStep("email");
                                                clearFeedback();
                                            }}
                                            className="text-xs font-semibold text-[#E34060] hover:underline"
                                        >
                                            Forgot password?
                                        </button>
                                    </div>
                                )}
                            </div>

                            {mode === "signup" && (
                                <PasswordField
                                    label="Confirm password"
                                    value={passwordConfirm}
                                    onChange={(e) => setPasswordConfirm(e.target.value)}
                                    placeholder="Re-enter your password"
                                    required
                                    autoComplete="new-password"
                                />
                            )}

                            {error && <ErrorNote message={error} />}

                            <PrimaryButton type="submit" loading={loading}>
                                {mode === "login" ? "Sign In" : "Create Account"}
                                <ArrowRight size={16} />
                            </PrimaryButton>
                        </form>

                        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-neutral-400">
                            <ShieldCheck size={14} className="shrink-0 text-[#23A2B3]" />
                            {mode === "login"
                                ? "Sign in securely using your email and password."
                                : "We will verify your email with a one-time code."}
                        </p>
                    </>
                )}

                {/* ── Step: OTP verification ── */}
                {step === "otp" && forgotPasswordStep === null && (
                    <form onSubmit={handleVerifyOTP} className="space-y-4">
                        <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#231E59] text-white">
                                <Mail size={17} />
                            </span>
                            <div className="min-w-0">
                                <p className="text-xs text-neutral-500">Code sent to</p>
                                <p className="truncate text-sm font-bold text-[#231E59]">
                                    {email}
                                </p>
                            </div>
                        </div>

                        {message && (
                            <p className="text-[13px] leading-relaxed text-neutral-500">
                                {message}
                            </p>
                        )}

                        <label className="block">
                            <span className="mb-1.5 block text-[13px] font-semibold text-neutral-700">
                                Six-digit verification code
                            </span>
                            <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                value={otp}
                                onChange={(e) =>
                                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                                }
                                placeholder="000000"
                                required
                                className={`${INPUT_BASE} h-14 px-4 text-center text-2xl font-black tracking-[0.5em] text-[#231E59]`}
                            />
                        </label>

                        {error && <ErrorNote message={error} />}

                        <PrimaryButton
                            type="submit"
                            loading={loading}
                            loadingText="Verifying..."
                            disabled={otp.length !== 6}
                        >
                            Verify email
                            <ShieldCheck size={17} />
                        </PrimaryButton>

                        <SecondaryButton
                            type="button"
                            disabled={loading}
                            onClick={handleResendOTP}
                        >
                            {loading ? "Sending..." : "Resend code"}
                        </SecondaryButton>

                        <TextButton type="button" onClick={handleBack}>
                            <ArrowLeft size={16} />
                            Back
                        </TextButton>

                        <p className="text-center text-xs text-neutral-400">
                            The verification code expires after 5 minutes.
                        </p>
                    </form>
                )}
            </div>
        </ModalFrame>
    );
};

export { LoginModal };
export default LoginModal;