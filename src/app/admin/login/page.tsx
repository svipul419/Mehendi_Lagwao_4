import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function Login() {
  if (await getUser()) redirect("/admin");
  return (
    <main className="login">
      <div className="login-card">
        <p className="adm-kicker">Mehendi Lagwao</p>
        <h1>Website manager</h1>
        <LoginForm />
      </div>
    </main>
  );
}
