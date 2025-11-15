'use client';

import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import InputField from '@/components/forms/InputField';
import FooterLink from '@/components/forms/FooterLink';
import { signInWithEmail } from "@/lib/actions/auth.actions";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";

const SignIn = () => {
    const router = useRouter()
    const { toast } = useToast()
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<SignInFormData>({
        defaultValues: {
            email: '',
            password: '',
        },
        mode: 'onBlur',
    });

    const onSubmit = async (data: SignInFormData) => {
        try {
            const result = await signInWithEmail(data);

            if (result.success) {
                // Show success message
                toast({
                    title: "Signed in successfully!",
                    description: "Redirecting to homepage...",
                });
                // Use full page reload to ensure session is properly loaded
                window.location.href = '/';
            } else {
                // Show detailed error message from the server
                toast({
                    title: "Sign in failed",
                    description: result.error || 'Failed to sign in. Please try again.',
                    variant: "destructive",
                });
            }
        } catch (e) {
            console.error(e);
            toast({
                title: "Sign in failed",
                description: e instanceof Error ? e.message : 'An unexpected error occurred. Please try again.',
                variant: "destructive",
            })
        }
    }

    return (
        <>
            <h1 className="form-title">Welcome back</h1>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <InputField
                    name="email"
                    label="Email"
                    placeholder="contact@jsmastery.com"
                    register={register}
                    error={errors.email}
                    validation={{ required: 'Email is required', pattern: /^\w+@\w+\.\w+$/ }}
                />

                <InputField
                    name="password"
                    label="Password"
                    placeholder="Enter your password"
                    type="password"
                    register={register}
                    error={errors.password}
                    validation={{ required: 'Password is required', minLength: 8 }}
                />

                <Button type="submit" disabled={isSubmitting} className="yellow-btn w-full mt-5">
                    {isSubmitting ? 'Signing In' : 'Sign In'}
                </Button>

                <FooterLink text="Don't have an account?" linkText="Create an account" href="/sign-up" />
            </form>
        </>
    );
};
export default SignIn;