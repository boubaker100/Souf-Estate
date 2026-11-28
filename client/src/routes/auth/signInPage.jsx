import { SignIn } from "@clerk/clerk-react";
import { arSA as ar } from "@clerk/localizations";
import AuthLayout from "@/components/layouts/AuthLayout";

function SignInPage() {
  return (
    <AuthLayout>
      <SignIn 
        routing="path" 
        path="/sign-in" 
        fallbackRedirectUrl="/" 
        signUpUrl="/sign-in"
        localization={ar}
        appearance={{
          elements: {
            footerAction: "hidden", 
            footerActionLink: "hidden",
            footer: "hidden"
          }
        }}
      />
    </AuthLayout>
  );
}

export default SignInPage;