import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { InfoPageLayout } from '../components/legal/InfoPageLayout.tsx';
import { useAppState } from '../hooks/useAppState.tsx';

export function PrivacyPolicy() {
  const { language } = useAppState();
  const isEn = language === 'en';

  return (
    <InfoPageLayout
      icon={ShieldCheck}
      title={isEn ? 'Privacy Policy' : 'গোপনীয়তা নীতি'}
      pageTitle={isEn ? 'Privacy Policy' : 'গোপনীয়তা নীতি'}
      description={
        isEn
          ? 'How your personal information is collected, stored, used, and protected when you use our website.'
          : 'আমাদের ওয়েবসাইট ব্যবহার করার সময় আপনার ব্যক্তিগত তথ্য কীভাবে সংগ্রহ, সংরক্ষণ, ব্যবহার এবং সুরক্ষিত করা হয়।'
      }
      lastUpdated={isEn ? '28 December 2026' : '২৮ ডিসেম্বর ২০২৬'}
      footerNav={
        isEn
          ? [
              { to: '/about', label: 'About Us' },
              { to: '/terms-and-conditions', label: 'Terms' },
              { to: '/contact', label: 'Contact Us' },
            ]
          : [
              { to: '/about', label: 'আমাদের সম্পর্কে' },
              { to: '/terms-and-conditions', label: 'ব্যবহারের শর্তাবলী' },
              { to: '/contact', label: 'যোগাযোগ করুন' },
            ]
      }
    >
      <section>
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Your Privacy Matters to Us' : 'আপনার গোপনীয়তা আমাদের কাছে গুরুত্বপূর্ণ'}
        </h2>
        <p>
          {isEn
            ? 'This Privacy Policy clearly explains how your personal information is collected, stored, used, and protected when you use MobileBoi.'
            : 'মোবাইল বই ব্যবহার করার সময় আপনার ব্যক্তিগত তথ্য কীভাবে সংগ্রহ, সংরক্ষণ, ব্যবহার এবং সুরক্ষিত করা হয়, তা এই গোপনীয়তা নীতিতে স্পষ্টভাবে ব্যাখ্যা করা হয়েছে।'}
        </p>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'What Information Do We Collect?' : 'আমরা কী ধরনের তথ্য সংগ্রহ করি?'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                When you browse as a guest, no personal information is stored on our servers; saved books, reading progress, and preferences stay strictly in your browser. When you create an account or sign in, we only collect and store the following information based on the features you use:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Your name.</li>
                <li>Email address.</li>
                <li>Account role, status (active/blocked), creation date, and last active timestamp.</li>
                <li>List of saved or bookmarked books.</li>
                <li>Reading progress, pages read, reading duration, and reading history.</li>
                <li>Downloaded book records.</li>
                <li>Aggregate anonymous counts only for total visits, book views, and downloads (with no IP address or personal identity stored).</li>
              </ul>
              <p>
                Currently, our website does not support custom profile photo uploads; default avatars are displayed for guest and registered readers. Similarly, messages submitted through the contact form are prepared directly in your own email app and are not stored separately in our database.
              </p>
            </>
          ) : (
            <>
              <p>
                আপনি গেস্ট হিসেবে পড়লে আমাদের সার্ভারে কোনো ব্যক্তিগত তথ্য সংরক্ষিত হয় না; সংরক্ষিত বই, পড়ার অগ্রগতি ও পছন্দসমূহ কেবল আপনার ব্রাউজারেই থাকে। আপনি অ্যাকাউন্ট তৈরি করলে বা লগইন করলে ব্যবহৃত ফিচার অনুযায়ী কেবল নিম্নলিখিত তথ্যগুলো সংগ্রহ ও সংরক্ষণ করা হয়:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>আপনার নাম।</li>
                <li>ইমেইল ঠিকানা।</li>
                <li>অ্যাকাউন্টের ভূমিকা (role), অবস্থা (active/blocked), তৈরি ও সর্বশেষ সক্রিয় থাকার সময়।</li>
                <li>সংরক্ষিত বা পছন্দের বইয়ের তালিকা।</li>
                <li>বই পড়ার অগ্রগতি, পঠিত পৃষ্ঠা, পড়ার সময় ও Reading History।</li>
                <li>ডাউনলোড করা বইয়ের রেকর্ড।</li>
                <li>সর্বজনীনভাবে শুধু মোট ভিজিট, বই দেখার সংখ্যা ও ডাউনলোডের বেনামী সংখ্যা (কোনো IP বা ব্যক্তিগত পরিচয় ছাড়াই)।</li>
              </ul>
              <p>
                বর্তমানে আমাদের ওয়েবসাইটে নিজস্ব প্রোফাইল ছবি আপলোডের সুবিধা নেই; গেস্ট ও নিবন্ধিত পাঠকদের জন্য ডিফল্ট ছবি প্রদর্শিত হয়। একইভাবে যোগাযোগের ফর্ম থেকে পাঠানো বার্তা সরাসরি আপনার নিজের ইমেইল অ্যাপের মাধ্যমে প্রস্তুত হয় এবং ওয়েবসাইটের ডেটাবেসে আলাদাভাবে সংরক্ষিত হয় না।
              </p>
            </>
          )}
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn
            ? 'Account & Password Security'
            : 'আপনার অ্যাকাউন্ট ও পাসওয়ার্ডের নিরাপত্তা'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                Account registration, email/password sign-in, Google Sign-In, sign-out, and password reset are handled through Google Firebase Authentication.
              </p>
              <p>
                Your password is never stored in readable form in our database, and no administrator has any ability to view your original password.
              </p>
              <p>
                We will never ask for your password or OTP via email or personal communication.
              </p>
            </>
          ) : (
            <>
              <p>
                আমাদের ওয়েবসাইটে ব্যবহৃত Google Firebase Authentication-এর মাধ্যমে অ্যাকাউন্ট তৈরি, ইমেইল/পাসওয়ার্ড লগইন, Google Sign-In, Logout এবং Password Reset পরিচালনা করা হয়।
              </p>
              <p>
                আপনার পাসওয়ার্ড কখনো আমাদের ডেটাবেসে সরাসরি পাঠযোগ্য অবস্থায় সংরক্ষিত হয় না এবং কোনো প্রশাসকের আপনার মূল পাসওয়ার্ড দেখার কোনো সুবিধা নেই।
              </p>
              <p>
                আমরা কখনো ইমেইল বা ব্যক্তিগত যোগাযোগের মাধ্যমে আপনার পাসওয়ার্ড অথবা OTP চাইব না।
              </p>
            </>
          )}
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Where Is Your Data Stored?' : 'আপনার তথ্য কোথায় সংরক্ষিত হয়?'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                Account credentials are managed by Google’s <strong>Firebase Authentication</strong>, and name, email, and library sync data are stored in <strong>Firebase Realtime Database</strong> (asia-southeast1 region). These services are governed by Google’s own Privacy Policy.
              </p>
              <p>
                Book PDF files and personal user data are stored separately: user data resides under <code className="rounded bg-[#E2E8F0]/70 px-1.5 py-0.5 font-mono text-[13.5px] dark:bg-[#1E3354]">users/</code> and <code className="rounded bg-[#E2E8F0]/70 px-1.5 py-0.5 font-mono text-[13.5px] dark:bg-[#1E3354]">userLibraries/</code>, while book PDF files are either hosted via external HTTPS links (such as Google Drive) or under a separate <code className="rounded bg-[#E2E8F0]/70 px-1.5 py-0.5 font-mono text-[13.5px] dark:bg-[#1E3354]">bookFiles/</code> node.
              </p>
            </>
          ) : (
            <>
              <p>
                ব্যবহারকারীর অ্যাকাউন্ট তথ্য Google-এর <strong>Firebase Authentication</strong> এবং নাম, ইমেইল ও লাইব্রেরি সিঙ্ক ডেটা <strong>Firebase Realtime Database</strong> (asia-southeast1 অঞ্চল)-এ সংরক্ষিত হয়। এসব পরিষেবা Google-এর নিজস্ব গোপনীয়তা নীতি দ্বারা পরিচালিত হয়।
              </p>
              <p>
                বইয়ের PDF ফাইল এবং ব্যবহারকারীর ব্যক্তিগত তথ্য আলাদাভাবে রাখা হয়: ব্যবহারকারীর তথ্য <code className="rounded bg-[#E2E8F0]/70 px-1.5 py-0.5 font-mono text-[13.5px] dark:bg-[#1E3354]">users/</code> ও <code className="rounded bg-[#E2E8F0]/70 px-1.5 py-0.5 font-mono text-[13.5px] dark:bg-[#1E3354]">userLibraries/</code> নোডে সংরক্ষিত হয়, আর বইয়ের PDF ফাইল হয় বহিঃস্থ HTTPS লিংকে (যেমন Google Drive) অথবা আলাদা <code className="rounded bg-[#E2E8F0]/70 px-1.5 py-0.5 font-mono text-[13.5px] dark:bg-[#1E3354]">bookFiles/</code> নোডে সংরক্ষিত থাকে।
              </p>
            </>
          )}
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn
            ? 'What Can Site Administrators See?'
            : 'ওয়েবসাইটের প্রশাসক কী দেখতে পারেন?'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                Under our database security rules (<code className="rounded bg-[#E2E8F0]/70 px-1.5 py-0.5 font-mono text-[13.5px] dark:bg-[#1E3354]">database.rules.json</code>), authorized administrators can view limited information strictly for administration, security, and user support, including:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>User name, email address, account status (active/blocked), and last active timestamp.</li>
                <li>Summary of saved books, reading progress, and downloads.</li>
              </ul>
              <p>
                Administrators cannot view your password, and no personal information is disclosed, sold, or altered without authorization.
              </p>
            </>
          ) : (
            <>
              <p>
                ডেটাবেস নিরাপত্তা নিয়ম (<code className="rounded bg-[#E2E8F0]/70 px-1.5 py-0.5 font-mono text-[13.5px] dark:bg-[#1E3354]">database.rules.json</code>) অনুযায়ী প্রশাসনিক কাজ, নিরাপত্তা এবং সহায়তা প্রদানের জন্য অনুমোদিত প্রশাসক সীমিত কিছু তথ্য দেখতে পারেন। এর মধ্যে রয়েছে:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>ব্যবহারকারীর নাম, ইমেইল ঠিকানা, অ্যাকাউন্টের অবস্থা (active/blocked) ও সক্রিয় থাকার সময়।</li>
                <li>সংরক্ষিত বই, পড়ার অগ্রগতি ও ডাউনলোডের সারসংক্ষেপ।</li>
              </ul>
              <p>
                প্রশাসক আপনার পাসওয়ার্ড দেখতে পারেন না এবং অনুমোদন ছাড়া কোনো ব্যক্তিগত তথ্য প্রকাশ, বিক্রি বা পরিবর্তন করা হয় না।
              </p>
            </>
          )}
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Why Do We Use Your Information?' : 'আমরা আপনার তথ্য কেন ব্যবহার করি?'}
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          {isEn ? (
            <>
              <li>To create and manage your account.</li>
              <li>To provide secure sign-in and password reset features.</li>
              <li>To save your favorite books and sync reading progress across devices.</li>
              <li>To improve site performance and resolve technical issues.</li>
              <li>To respond to your complaints and suggestions (via email).</li>
              <li>To prevent spam, abuse, and unauthorized activity.</li>
            </>
          ) : (
            <>
              <li>অ্যাকাউন্ট তৈরি ও পরিচালনা করতে।</li>
              <li>নিরাপদ Login এবং Password Reset-এর সুবিধা দিতে।</li>
              <li>আপনার পছন্দের বই ও পড়ার অগ্রগতি সংরক্ষণ ও ডিভাইসের মধ্যে সিঙ্ক করতে।</li>
              <li>ওয়েবসাইটের কার্যকারিতা উন্নত করতে ও প্রযুক্তিগত সমস্যা সমাধান করতে।</li>
              <li>আপনার অভিযোগ ও পরামর্শের উত্তর দিতে (ইমেইলের মাধ্যমে)।</li>
              <li>স্প্যাম, অপব্যবহার এবং অননুমোদিত কার্যকলাপ প্রতিরোধ করতে।</li>
            </>
          )}
        </ul>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Do We Sell Your Information?' : 'আমরা কি আপনার তথ্য বিক্রি করি?'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                No. Our policy is never to sell or rent user personal information, nor use it for unauthorized advertising purposes.
              </p>
              <p>
                Limited data processing may occur only through essential infrastructure providers required to operate the site (Google Firebase) or where required by applicable law.
              </p>
            </>
          ) : (
            <>
              <p>
                না। আমাদের নীতি হলো ব্যবহারকারীর ব্যক্তিগত তথ্য বিক্রি বা ভাড়া না দেওয়া এবং অনুমতি ছাড়া বিজ্ঞাপনের উদ্দেশ্যে ব্যবহার না করা।
              </p>
              <p>
                ওয়েবসাইট পরিচালনার জন্য প্রয়োজনীয় প্রযুক্তিগত পরিষেবা প্রদানকারী (Google Firebase) অথবা প্রযোজ্য আইনি বাধ্যবাধকতার ক্ষেত্রে সীমিত তথ্য প্রক্রিয়াকরণ হতে পারে।
              </p>
            </>
          )}
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn
            ? 'Cookies, Local Storage & Session Storage'
            : 'Cookies, Local Storage ও Session Storage'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                We currently do not run third-party ad trackers or Google Analytics scripts on this website. However, browser Local Storage and Session Storage are used to keep essential features working:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li><strong>Local Storage:</strong> Theme preference (light/dark mode), language selection, guest mode and onboarding status, saved books, reading progress, download list, recent searches, last seen notifications, and reader sound/settings.</li>
                <li><strong>Session Storage:</strong> Showing the splash screen once per session, remembering scroll position, and preventing visit/view/download counters from incrementing repeatedly during the same session.</li>
                <li><strong>Authentication Persistence:</strong> Firebase Authentication uses local browser storage to keep you signed in across sessions.</li>
              </ul>
            </>
          ) : (
            <>
              <p>
                বর্তমানে ওয়েবসাইটে কোনো তৃতীয় পক্ষের বিজ্ঞাপন ট্র্যাকার বা Google Analytics স্ক্রিপ্ট চালু নেই। তবে ওয়েবসাইটের মৌলিক সুবিধা সচল রাখতে ব্রাউজারের Local Storage ও Session Storage ব্যবহার করা হয়:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li><strong>Local Storage:</strong> থিম পছন্দ (লাইট/ডার্ক মোড), ভাষা নির্বাচন, গেস্ট মোড ও অনবোর্ডিং অবস্থা, সংরক্ষিত বই, পড়ার অগ্রগতি, ডাউনলোড তালিকা, সাম্প্রতিক অনুসন্ধান, শেষ দেখা নোটিফিকেশন ও রিডারের শব্দ/সেটিংস।</li>
                <li><strong>Session Storage:</strong> এক সেশনে স্প্ল্যাশ স্ক্রিন একবার দেখানো, স্ক্রল পজিশন মনে রাখা এবং একই সেশনে মোট ভিজিট/বই দেখা/ডাউনলোড কাউন্টার যেন বারবার বেড়ে না যায় তা নিশ্চিত করা।</li>
                <li><strong>Authentication Persistence:</strong> লগইন সেশন ধরে রাখতে Firebase Authentication ব্রাউজারের লোকাল স্টোরেজ ব্যবহার করে।</li>
              </ul>
            </>
          )}
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn
            ? 'Data Retention, Security & Deletion'
            : 'তথ্য সংরক্ষণ, নিরাপত্তা ও মুছে ফেলার নিয়ম'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                Your library and account information remains stored in Firebase Realtime Database for as long as your account is active. Guest readers can clear their local browser data at any time through browser settings.
              </p>
              <p>
                Currently there is no automated “Delete Account” button inside the website. If you wish to permanently delete your account or personal data, please contact us through our Contact Us page or directly via email. After verification, your data will be promptly deleted from Firebase Authentication and Realtime Database.
              </p>
              <p>
                We protect user data using Firebase security rules and HTTPS connections. However, no online service can guarantee 100% absolute security.
              </p>
            </>
          ) : (
            <>
              <p>
                আপনার অ্যাকাউন্ট সক্রিয় থাকা পর্যন্ত আপনার লাইব্রেরি ও অ্যাকাউন্টের তথ্য Firebase Realtime Database-এ সংরক্ষিত থাকে। গেস্ট পাঠকদের ব্রাউজার ডেটা আপনি যেকোনো সময় ব্রাউজার সেটিংস থেকে মুছে ফেলতে পারেন।
              </p>
              <p>
                বর্তমানে ওয়েবসাইটের ভেতর স্বয়ংক্রিয় “অ্যাকাউন্ট মুছে ফেলুন” বাটন নেই। আপনি অ্যাকাউন্ট বা ব্যক্তিগত তথ্য স্থায়ীভাবে মুছে ফেলতে চাইলে আমাদের যোগাযোগ করুন পেজ অথবা সরাসরি ইমেইলের মাধ্যমে অনুরোধ পাঠাতে পারেন। অনুরোধ যাচাইয়ের পর Firebase Authentication এবং Realtime Database থেকে সংশ্লিষ্ট তথ্য দ্রুত মুছে ফেলা হবে।
              </p>
              <p>
                আমরা ব্যবহারকারীর তথ্য সুরক্ষিত রাখার জন্য Firebase নিরাপত্তা নিয়ম ও HTTPS সংযোগ ব্যবহার করি। তবে কোনো অনলাইন পরিষেবার ক্ষেত্রে শতভাগ নিরাপত্তার নিশ্চয়তা দেওয়া সম্ভব নয়।
              </p>
            </>
          )}
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Minor Users' : 'অপ্রাপ্তবয়স্ক ব্যবহারকারী'}
        </h2>
        <p>
          {isEn
            ? 'MobileBoi is an educational platform. However, parental permission and supervision are encouraged when minors (under 13 or 18 depending on applicable law) create an account. If a parent or guardian believes their child’s data was stored without consent, please contact us and we will take prompt action.'
            : 'মোবাইল বই একটি শিক্ষামূলক প্ল্যাটফর্ম। তবে অপ্রাপ্তবয়স্ক পাঠকদের (প্রযোজ্য আইন অনুযায়ী ১৩ বা ১৮ বছরের কম বয়সী) অ্যাকাউন্ট তৈরি করার ক্ষেত্রে অভিভাবকের অনুমতি ও তদারকি কাম্য। কোনো অভিভাবকের মনে হলে তাঁর সন্তানের তথ্য অনুমতি ছাড়া সংরক্ষিত হয়েছে, অনুগ্রহ করে আমাদের সঙ্গে যোগাযোগ করলে আমরা দ্রুত ব্যবস্থা নেব।'}
        </p>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Third-Party Websites' : 'তৃতীয় পক্ষের ওয়েবসাইট'}
        </h2>
        <p>
          {isEn
            ? 'Our platform may contain links to Google Drive, original book sources, or other third-party websites. Those services have their own privacy policies and terms of use.'
            : 'আমাদের প্ল্যাটফর্মে Google Drive, বইয়ের মূল উৎস অথবা অন্যান্য তৃতীয় পক্ষের ওয়েবসাইটের লিংক থাকতে পারে। সেই পরিষেবাগুলোর নিজস্ব গোপনীয়তা নীতি ও ব্যবহারের শর্তাবলী রয়েছে।'}
        </p>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Your Rights & Contact' : 'আপনার অধিকার ও যোগাযোগ'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                Under applicable privacy laws, you have the right to know what personal information we hold, request corrections to inaccurate data, request account deletion, and raise concerns regarding how your data is used.
              </p>
              <p>
                Responsible contact for requests or grievances: <strong>Sayan Kumar Patra</strong> (Founder — Habajaba Tech), Email:{' '}
                <a
                  href="mailto:developerssayan@gmail.com"
                  className="font-medium text-[#10243B] underline decoration-[#CBD5E1] underline-offset-4 hover:decoration-current dark:text-[#F4C542] dark:decoration-[#334E73]"
                >
                  developerssayan@gmail.com
                </a>
              </p>
            </>
          ) : (
            <>
              <p>
                প্রযোজ্য গোপনীয়তা আইন অনুযায়ী আপনি আপনার ব্যক্তিগত তথ্য সম্পর্কে জানতে, ভুল তথ্য সংশোধনের অনুরোধ করতে, অ্যাকাউন্ট মুছে ফেলার আবেদন করতে এবং ব্যক্তিগত তথ্যের ব্যবহার সম্পর্কে অভিযোগ জানাতে পারেন।
              </p>
              <p>
                অভিযোগ বা অনুরোধ গ্রহণের দায়িত্বপ্রাপ্ত: <strong>সায়ান কুমার পাত্র</strong> (প্রতিষ্ঠাতা — হাবাজাবা টেক), ইমেইল:{' '}
                <a
                  href="mailto:developerssayan@gmail.com"
                  className="font-medium text-[#10243B] underline decoration-[#CBD5E1] underline-offset-4 hover:decoration-current dark:text-[#F4C542] dark:decoration-[#334E73]"
                >
                  developerssayan@gmail.com
                </a>
              </p>
            </>
          )}
          <p className="pt-0.5">
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 font-semibold text-[#10243B] underline decoration-[#10243B]/35 underline-offset-4 transition-colors hover:decoration-[#10243B] dark:text-[#F4C542] dark:decoration-[#F4C542]/40 dark:hover:decoration-[#F4C542]"
            >
              <span>
                {isEn
                  ? 'Send a request via the Contact Us page'
                  : 'যোগাযোগ করুন পেজ থেকে অনুরোধ পাঠান'}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </Link>
          </p>
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Changes to This Privacy Policy' : 'গোপনীয়তা নীতির পরিবর্তন'}
        </h2>
        <p>
          {isEn
            ? 'This Privacy Policy may be updated as website features, technologies, or applicable laws change. The latest actual update date will be shown at the top of this page.'
            : 'ওয়েবসাইটের ফিচার, প্রযুক্তি অথবা প্রযোজ্য আইন পরিবর্তিত হলে এই গোপনীয়তা নীতিও আপডেট করা হতে পারে। পেজের উপরের অংশে সর্বশেষ আপডেটের প্রকৃত তারিখ উল্লেখ থাকবে।'}
        </p>
      </section>
    </InfoPageLayout>
  );
}
