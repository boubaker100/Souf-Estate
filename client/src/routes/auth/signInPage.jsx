import { SignIn } from "@clerk/clerk-react";
import AuthLayout from "@/components/layouts/AuthLayout";

function SignInPage() {
  return (
    <AuthLayout>
      <SignIn 
        routing="path" 
        path="/sign-in" 
        fallbackRedirectUrl="/" 
      />
    </AuthLayout>
  );
}

export default SignInPage;