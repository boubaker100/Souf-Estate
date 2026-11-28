import { SignIn } from "@clerk/clerk-react";
import AuthLayout from "@/components/layouts/AuthLayout";

function SignInPage() {
  return (
    <AuthLayout>
      <SignIn 
        routing="path" 
        path="/sign-in" 
        fallbackRedirectUrl="/" 
        signUpUrl="/sign-in"
      />
    </AuthLayout>
  );
}

export default SignInPage;