import { ArrowRight, Info, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { InfoPageLayout } from '../components/legal/InfoPageLayout.tsx';

export function About() {
  return (
    <InfoPageLayout
      icon={Info}
      title="আমাদের সম্পর্কে"
      pageTitle="আমাদের সম্পর্কে"
      description="জ্ঞান হোক সবার জন্য উন্মুক্ত — মোবাইল বই সম্পর্কে আমাদের উদ্দেশ্য, সংগ্রহ পদ্ধতি ও অঙ্গীকার।"
      footerNav={[
        { to: '/privacy-policy', label: 'গোপনীয়তা নীতি' },
        { to: '/terms-and-conditions', label: 'ব্যবহারের শর্তাবলী' },
        { to: '/contact', label: 'যোগাযোগ করুন' },
      ]}
    >
      <section>
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          জ্ঞান হোক সবার জন্য উন্মুক্ত
        </h2>
        <div className="space-y-1.5">
          <p>
            আমাদের এই ডিজিটাল লাইব্রেরি একটি শিক্ষামূলক ও অবাণিজ্যিক উদ্যোগ। প্রযুক্তি, শিক্ষা এবং জ্ঞান অর্জনের সুযোগকে আরও সহজ ও সকলের কাছে পৌঁছে দেওয়াই আমাদের মূল উদ্দেশ্য।
          </p>
          <p>
            আমরা বিশ্বাস করি, আর্থিক সীমাবদ্ধতা যেন কখনো একজন শিক্ষার্থীর জ্ঞান অর্জনের পথে বাধা হয়ে না দাঁড়ায়।
          </p>
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          আমাদের উদ্দেশ্য
        </h2>
        <div className="space-y-1.5">
          <p>
            আমাদের প্রচেষ্টা হলো শিক্ষার্থী, শিক্ষক, প্রযুক্তিপ্রেমী এবং আগ্রহী পাঠকদের জন্য এমন একটি ডিজিটাল প্ল্যাটফর্ম তৈরি করা, যেখানে তাঁরা সহজেই বিভিন্ন বিষয়ের বই খুঁজে পাবেন, পড়তে পারবেন এবং অনুমোদিত ক্ষেত্রে ডাউনলোড করতে পারবেন।
          </p>
          <p>
            এই উদ্যোগের মূল উদ্দেশ্য কোনো আর্থিক লাভ অর্জন নয়, বরং জ্ঞান ও শিক্ষার প্রসার ঘটানো।
          </p>
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          আমরা বই কোথা থেকে সংগ্রহ করি?
        </h2>
        <div className="space-y-1.5">
          <p>
            আমরা Google Search, বিভিন্ন ওয়েবসাইট, অনলাইন লাইব্রেরি এবং ইন্টারনেটে উপলব্ধ বিভিন্ন উৎস অনুসন্ধান করে শিক্ষামূলক বই ও PDF-এর সন্ধান করি।
          </p>
          <p>
            আমাদের লক্ষ্য হলো বৈধভাবে বিনামূল্যে পড়া বা বিতরণের জন্য উপলব্ধ বইগুলো পাঠকদের কাছে সহজভাবে উপস্থাপন করা।
          </p>
          <p>
            তবে প্রতিটি বইয়ের কপিরাইট, লাইসেন্স এবং পুনঃপ্রকাশের অনুমতি সম্পূর্ণভাবে যাচাই করা সব ক্ষেত্রে সম্ভব হয়ে ওঠেনি। ইন্টারনেটে কোনো বই বিনামূল্যে পাওয়া যাওয়ার অর্থ এই নয় যে সেটি কপিরাইটমুক্ত।
          </p>
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 flex items-center gap-1.5 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          <Shield
            className="h-[18px] w-[18px] shrink-0 text-[#10243B] dark:text-[#F4C542]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>লেখক ও প্রকাশকদের প্রতি আমাদের সম্মান</span>
        </h2>
        <div className="space-y-1.5">
          <p>
            আমরা প্রত্যেক লেখক, প্রকাশক, অনুবাদক এবং প্রকৃত স্বত্বাধিকারীর পরিশ্রম ও মেধাস্বত্বকে আন্তরিকভাবে সম্মান করি।
          </p>
          <p>
            আমাদের ওয়েবসাইটে প্রদর্শিত তৃতীয় পক্ষের বই, প্রচ্ছদ ও সংশ্লিষ্ট কনটেন্টের মালিকানা আমরা দাবি করি না। সংশ্লিষ্ট অধিকার তাঁদের প্রকৃত স্বত্বাধিকারীদের কাছেই থাকে।
          </p>
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 flex items-center gap-1.5 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          <Shield
            className="h-[18px] w-[18px] shrink-0 text-[#10243B] dark:text-[#F4C542]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>কোনো বই নিয়ে আপনার আপত্তি রয়েছে?</span>
        </h2>
        <div className="space-y-1.5">
          <p>
            আমাদের ওয়েবসাইটে প্রকাশিত কোনো বই আপনার মেধাস্বত্ব লঙ্ঘন করলে, আপনার অনুমতি ছাড়া প্রকাশিত হয়ে থাকলে কিংবা কোনো বৈধ কারণে আপনি আপত্তি জানাতে চাইলে, অনুগ্রহ করে আমাদের সঙ্গে যোগাযোগ করুন।
          </p>
          <p>
            আপনি লেখক, প্রকাশক, স্বত্বাধিকারী, সংশ্লিষ্ট দলের সদস্য অথবা একজন সচেতন পাঠক হলেও আমাদের বিষয়টি জানাতে পারেন।
          </p>
          <p>
            অভিযোগ জানানোর প্রক্রিয়া আমরা যথাসম্ভব সহজ রাখতে চাই। অভিযোগ পাওয়ার পর যথাযথ গুরুত্ব দিয়ে দ্রুত ব্যবস্থা গ্রহণ করব। বিশ্বাসযোগ্য কপিরাইট অভিযোগের ক্ষেত্রে সংশ্লিষ্ট বইয়ের অ্যাক্সেস দ্রুত বন্ধ করা হবে এবং প্রয়োজন অনুযায়ী সেটি স্থায়ীভাবে অপসারণ করা হবে।
          </p>
          <p>প্রয়োজনে স্বত্ব বা প্রতিনিধিত্বের ন্যূনতম প্রমাণ চাওয়া হতে পারে।</p>
          <p>কোনো লেখক বা প্রকাশকের ক্ষতি করা আমাদের উদ্দেশ্য নয়।</p>
          <p className="pt-0.5">
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 font-semibold text-[#10243B] underline decoration-[#10243B]/35 underline-offset-4 transition-colors hover:decoration-[#10243B] dark:text-[#F4C542] dark:decoration-[#F4C542]/40 dark:hover:decoration-[#F4C542]"
            >
              <span>যোগাযোগ করুন পেজে অভিযোগ জানান</span>
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </Link>
          </p>
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          আমাদের অঙ্গীকার
        </h2>
        <div className="space-y-1.5">
          <p>
            আমরা শিক্ষার প্রসার, ব্যবহারকারীদের সুবিধা এবং লেখক ও প্রকাশকদের অধিকারের প্রতি সম্মান বজায় রেখে এই প্ল্যাটফর্মকে উন্নত করার চেষ্টা করছি।
          </p>
          <p>
            আপনাদের পরামর্শ, সহযোগিতা এবং গঠনমূলক সমালোচনা আমাদের কাছে অত্যন্ত মূল্যবান।
          </p>
          <p className="pt-0.5 font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
            জ্ঞান ভাগ করে নেওয়াই আমাদের অনুপ্রেরণা।
          </p>
        </div>
      </section>
    </InfoPageLayout>
  );
}
