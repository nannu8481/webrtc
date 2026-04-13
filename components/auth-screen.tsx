"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { getHost, makeId, saveHost } from "@/lib/demo-store";

type Mode = "login" | "register";

export function AuthScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("Tarun Host");
  const [email, setEmail] = useState("host@example.com");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");

  useEffect(() => {
    if (getHost()) {
      router.replace("/dashboard");
    }
  }, [router]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!email.includes("@") || password.length < 8) {
      setError("Use a valid email and a password with at least 8 characters.");
      return;
    }

    saveHost({
      id: makeId("host"),
      name: mode === "register" ? name.trim() || "Room Host" : "Room Host",
      email,
      token: `demo-jwt-${crypto.randomUUID()}`,
    });
    router.push("/dashboard");
  }

  return (
    <main className="min-h-screen bg-[#f7f8fb]">
      <section className="mx-auto grid min-h-screen w-full max-w-6xl gap-8 px-5 py-8 md:grid-cols-[1fr_420px] md:items-center md:px-8">
        <div className="flex flex-col gap-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-normal text-[#287d73]">
              ITDA Meet
            </p>
            <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-tight text-[#162033] md:text-6xl">
              Host secure video rooms and bring guests in with a link.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-[#516074]">
              Create rooms as an authenticated host, share invite URLs, and run
              a live call with audio, video, and moderation controls.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {["JWT host login", "Public guest links", "WebRTC controls"].map(
              (item) => (
                <div
                  className="rounded-lg border border-[#d7dee8] bg-white p-4 shadow-sm"
                  key={item}
                >
                  <p className="text-sm font-semibold text-[#162033]">{item}</p>
                </div>
              ),
            )}
          </div>

          <div className="overflow-hidden rounded-lg border border-[#d7dee8] bg-[#1b2937]">
            <Image
              alt="Video meeting preview"
              className="h-64 w-full object-cover opacity-90"
              height={640}
              src="https://images.unsplash.com/photo-1616587226960-4a03badbe8bf?auto=format&fit=crop&w=1200&q=80"
              width={1200}
            />
          </div>
        </div>

        <form
          className="rounded-lg border border-[#d7dee8] bg-white p-6 shadow-sm"
          onSubmit={submit}
        >
          <div className="flex rounded-lg bg-[#edf2f7] p-1">
            {(["login", "register"] as Mode[]).map((item) => (
              <button
                className={`h-10 flex-1 rounded-md text-sm font-semibold ${
                  mode === item
                    ? "bg-white text-[#162033] shadow-sm"
                    : "text-[#516074]"
                }`}
                key={item}
                onClick={() => setMode(item)}
                type="button"
              >
                {item === "login" ? "Login" : "Register"}
              </button>
            ))}
          </div>

          <h2 className="mt-6 text-2xl font-bold text-[#162033]">
            {mode === "login" ? "Host login" : "Create host account"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#516074]">
            Demo credentials are stored locally. Swap this boundary for Spring
            Security JWT endpoints when the backend is available.
          </p>

          <div className="mt-6 flex flex-col gap-4">
            {mode === "register" ? (
              <label className="text-sm font-semibold text-[#303b4f]">
                Name
                <input
                  className="mt-2 h-11 w-full rounded-lg border border-[#cad3df] px-3 text-[#162033] outline-none focus:border-[#287d73]"
                  onChange={(event) => setName(event.target.value)}
                  value={name}
                />
              </label>
            ) : null}

            <label className="text-sm font-semibold text-[#303b4f]">
              Email
              <input
                className="mt-2 h-11 w-full rounded-lg border border-[#cad3df] px-3 text-[#162033] outline-none focus:border-[#287d73]"
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                value={email}
              />
            </label>

            <label className="text-sm font-semibold text-[#303b4f]">
              Password
              <input
                className="mt-2 h-11 w-full rounded-lg border border-[#cad3df] px-3 text-[#162033] outline-none focus:border-[#287d73]"
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                value={password}
              />
            </label>
          </div>

          {error ? <p className="mt-4 text-sm text-[#b42318]">{error}</p> : null}

          <button className="mt-6 h-12 w-full rounded-lg bg-[#287d73] px-4 font-semibold text-white hover:bg-[#226b62]">
            Continue as host
          </button>

          <p className="mt-5 text-center text-sm text-[#516074]">
            Joining as a guest? Open a host invite link or try{" "}
            <Link className="font-semibold text-[#287d73]" href="/room/demo">
              the demo room
            </Link>
            .
          </p>
        </form>
      </section>
    </main>
  );
}
