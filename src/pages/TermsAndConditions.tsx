import { ArrowRight, FileText, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { InfoPageLayout } from '../components/legal/InfoPageLayout.tsx';
import { useAppState } from '../hooks/useAppState.tsx';

export function TermsAndConditions() {
  const { language } = useAppState();
  const isEn = language === 'en';

  return (
    <InfoPageLayout
      icon={FileText}
      title={isEn ? 'Terms & Conditions' : 'ব্যবহারের শর্তাবলী'}
      pageTitle={isEn ? 'Terms & Conditions' : 'ব্যবহারের শর্তাবলী'}
      description={
        isEn
          ? 'Welcome to our digital library. Please read the following terms before using this website.'
          : 'আমাদের ডিজিটাল লাইব্রেরিতে আপনাকে স্বাগতম। এই ওয়েবসাইট ব্যবহার করার আগে অনুগ্রহ করে নিম্নলিখিত শর্তাবলী পড়ুন।'
      }
      lastUpdated={isEn ? '28 December 2026' : '২৮ ডিসেম্বর ২০২৬'}
      footerNav={
        isEn
          ? [
              { to: '/about', label: 'About Us' },
              { to: '/privacy-policy', label: 'Privacy Policy' },
              { to: '/contact', label: 'Contact Us' },
            ]
          : [
              { to: '/about', label: 'আমাদের সম্পর্কে' },
              { to: '/privacy-policy', label: 'গোপনীয়তা নীতি' },
              { to: '/contact', label: 'যোগাযোগ করুন' },
            ]
      }
    >
      <section>
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn
            ? 'Welcome to Our Digital Library'
            : 'আমাদের ডিজিটাল লাইব্রেরিতে আপনাকে স্বাগতম'}
        </h2>
        <p>
          {isEn
            ? 'Please read the following terms carefully before using this website. Continuing to use the site means you acknowledge and agree to these terms.'
            : 'এই ওয়েবসাইট ব্যবহার করার আগে অনুগ্রহ করে নিম্নলিখিত শর্তাবলী পড়ুন। ওয়েবসাইট ব্যবহার অব্যাহত রাখার অর্থ হলো আপনি এই শর্তাবলী সম্পর্কে অবগত রয়েছেন।'}
        </p>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Educational Use' : 'শিক্ষামূলক ব্যবহার'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                This website is created primarily for education, personal study, research, and acquiring knowledge.
              </p>
              <p>
                The availability of a book on this website does not imply permission to use or republish it for any arbitrary purpose.
              </p>
            </>
          ) : (
            <>
              <p>
                আমাদের ওয়েবসাইট মূলত শিক্ষা, ব্যক্তিগত পড়াশোনা, গবেষণা এবং জ্ঞান অর্জনের উদ্দেশ্যে তৈরি করা হয়েছে।
              </p>
              <p>
                ওয়েবসাইটে কোনো বই উপলব্ধ থাকার অর্থ এই নয় যে আপনি সেটি যেকোনো উদ্দেশ্যে ব্যবহার বা পুনঃপ্রকাশ করার অনুমতি পেয়েছেন।
              </p>
            </>
          )}
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Rules for Users' : 'ব্যবহারকারীদের জন্য নিয়মাবলী'}
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          {isEn ? (
            <>
              <li>Do not misuse or abuse the website.</li>
              <li>Do not commercially sell books without proper permission.</li>
              <li>Do not distribute or republish books in violation of their license.</li>
              <li>Do not attempt unauthorized access to another user’s account.</li>
              <li>Do not engage in harmful activities, spam, or hacking attempts.</li>
              <li>Do not knowingly submit false or misleading complaints.</li>
            </>
          ) : (
            <>
              <li>ওয়েবসাইটের অপব্যবহার করা যাবে না।</li>
              <li>অনুমতি ছাড়া বই বাণিজ্যিকভাবে বিক্রি করা যাবে না।</li>
              <li>সংশ্লিষ্ট লাইসেন্স লঙ্ঘন করে বই বিতরণ বা পুনঃপ্রকাশ করা যাবে না।</li>
              <li>অন্য ব্যবহারকারীর অ্যাকাউন্টে অননুমোদিত প্রবেশের চেষ্টা করা যাবে না।</li>
              <li>ওয়েবসাইটে ক্ষতিকর কার্যকলাপ, Spam বা Hacking-এর চেষ্টা করা যাবে না।</li>
              <li>ইচ্ছাকৃতভাবে মিথ্যা বা বিভ্রান্তিকর অভিযোগ করা যাবে না।</li>
            </>
          )}
        </ul>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 flex items-center gap-1.5 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          <Shield
            className="h-[18px] w-[18px] shrink-0 text-[#10243B] dark:text-[#F4C542]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{isEn ? 'Copyright & Intellectual Property' : 'কপিরাইট ও মেধাস্বত্ব'}</span>
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                All rights to third-party books, PDFs, covers, author photos, and related materials displayed on this website belong to their rightful owners.
              </p>
              <p>We do not claim ownership of these materials.</p>
              <p>
                Our non-commercial purpose does not override the copyright or licensing terms of any book.
              </p>
            </>
          ) : (
            <>
              <p>
                ওয়েবসাইটে প্রদর্শিত তৃতীয় পক্ষের বই, PDF, প্রচ্ছদ, লেখকের ছবি এবং সংশ্লিষ্ট উপকরণের অধিকার তাঁদের প্রকৃত স্বত্বাধিকারীদের কাছে সংরক্ষিত।
              </p>
              <p>আমরা এসব উপকরণের মালিকানা দাবি করি না।</p>
              <p>
                আমাদের অবাণিজ্যিক উদ্দেশ্য কোনো বইয়ের কপিরাইট বা লাইসেন্সের শর্ত বাতিল করে না।
              </p>
            </>
          )}
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 flex items-center gap-1.5 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          <Shield
            className="h-[18px] w-[18px] shrink-0 text-[#10243B] dark:text-[#F4C542]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>
            {isEn
              ? 'Copyright & Takedown Policy'
              : 'বই অপসারণের নীতি (Copyright & Takedown Policy)'}
          </span>
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                If you believe any book on our website was published without authorization or infringes your intellectual property, you may notify us directly via email or through the Contact Us page.
              </p>
              <p>Where possible, please include the following in your report:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Title of the book.</li>
                <li>Author’s name.</li>
                <li>Link to the book on our website.</li>
                <li>Reason for requesting removal.</li>
                <li>Your relationship to the book, if applicable.</li>
              </ul>
              <p>
                Even as a general reader, you are welcome to alert us about any potential copyright concern.
              </p>
              <p>
                Once a credible report comes to our attention, we unpublish the book as quickly as possible to block public access under our control — disabling public access to both the book listing and any PDF file stored in our database. After review, the book is permanently removed as needed.
              </p>
              <p>There is no fee required to submit a takedown report.</p>
            </>
          ) : (
            <>
              <p>
                আপনি যদি মনে করেন আমাদের ওয়েবসাইটে প্রকাশিত কোনো বই অনুমতি ছাড়া প্রকাশিত হয়েছে বা আপনার মেধাস্বত্ব লঙ্ঘন করছে, তাহলে সরাসরি আমাদের ইমেইলের মাধ্যমে অথবা যোগাযোগ করুন পেজ থেকে জানাতে পারেন।
              </p>
              <p>অভিযোগে সম্ভব হলে উল্লেখ করুন:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>বইটির নাম।</li>
                <li>লেখকের নাম।</li>
                <li>আমাদের ওয়েবসাইটে বইটির লিংক।</li>
                <li>বইটি অপসারণের কারণ।</li>
                <li>বইটির সঙ্গে আপনার সম্পর্ক, যদি প্রযোজ্য হয়।</li>
              </ul>
              <p>
                আপনি একজন সাধারণ পাঠক হলেও সম্ভাব্য কপিরাইট লঙ্ঘন সম্পর্কে আমাদের সতর্ক করতে পারেন।
              </p>
              <p>
                বিশ্বাসযোগ্য অভিযোগ নজরে আসার পর আমরা যত দ্রুত সম্ভব সংশ্লিষ্ট বইটির প্রকাশনা বন্ধ (unpublish) করে আমাদের নিয়ন্ত্রণাধীন পাবলিক অ্যাক্সেস বন্ধ করি—যার ফলে বইটির তথ্য ও আমাদের ডেটাবেসে সংরক্ষিত PDF ফাইল উভয়েরই সর্বজনীন অ্যাক্সেস বন্ধ হয়ে যায়। প্রয়োজন অনুযায়ী অভিযোগ যাচাই করে বইটি স্থায়ীভাবে অপসারণ করা হয়।
              </p>
              <p>অভিযোগ জানানোর জন্য কোনো অর্থ প্রদান করতে হবে না।</p>
            </>
          )}
          <p className="pt-0.5">
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 font-semibold text-[#10243B] underline decoration-[#10243B]/35 underline-offset-4 transition-colors hover:decoration-[#10243B] dark:text-[#F4C542] dark:decoration-[#F4C542]/40 dark:hover:decoration-[#F4C542]"
            >
              <span>
                {isEn
                  ? 'Submit a report on the Contact Us page'
                  : 'যোগাযোগ করুন পেজে অভিযোগ জানান'}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </Link>
          </p>
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Accuracy of Information' : 'তথ্যের নির্ভুলতা'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                We strive to present book, author, publisher, and related metadata as accurately as possible.
              </p>
              <p>
                However, errors, omissions, older editions, or broken links may occasionally occur. Please let us know if you spot any inaccuracy.
              </p>
            </>
          ) : (
            <>
              <p>
                আমরা বই, লেখক, প্রকাশক এবং সংশ্লিষ্ট তথ্য যথাসম্ভব সঠিকভাবে উপস্থাপন করার চেষ্টা করি।
              </p>
              <p>
                তবে কোনো তথ্যের ভুল, অসম্পূর্ণতা, পুরোনো সংস্করণ বা অনুপলব্ধ লিংক থাকতে পারে। এমন কিছু নজরে এলে আমাদের জানাতে পারেন।
              </p>
            </>
          )}
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Changes to the Service' : 'পরিষেবার পরিবর্তন'}
        </h2>
        <p>
          {isEn
            ? 'Books, features, or services may be modified, temporarily suspended, or removed due to technical updates, security, copyright complaints, or other legitimate reasons.'
            : 'প্রযুক্তিগত উন্নয়ন, নিরাপত্তা, কপিরাইট সংক্রান্ত অভিযোগ অথবা অন্যান্য বৈধ কারণে কোনো বই, ফিচার বা পরিষেবা পরিবর্তন, সাময়িকভাবে বন্ধ কিংবা অপসারণ করা হতে পারে।'}
        </p>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Account Responsibility' : 'অ্যাকাউন্ট সংক্রান্ত দায়িত্ব'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>Users are responsible for keeping their own account and login credentials secure.</p>
              <p>
                In cases of rule violations or harmful activity, an account may be temporarily restricted or suspended with valid cause and in accordance with applicable law.
              </p>
            </>
          ) : (
            <>
              <p>
                নিজের অ্যাকাউন্ট এবং Login তথ্য সুরক্ষিত রাখার দায়িত্ব ব্যবহারকারীর।
              </p>
              <p>
                নিয়ম লঙ্ঘন বা ক্ষতিকর কার্যকলাপের ক্ষেত্রে যথাযথ কারণ ও প্রযোজ্য আইন অনুসারে সংশ্লিষ্ট অ্যাকাউন্ট সাময়িকভাবে সীমাবদ্ধ বা বন্ধ করা হতে পারে।
              </p>
            </>
          )}
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          {isEn ? 'Limitation of Liability' : 'দায়বদ্ধতার সীমা'}
        </h2>
        <div className="space-y-1.5">
          {isEn ? (
            <>
              <p>
                We strive to keep this website accurate, safe, and running smoothly. However, we cannot guarantee uninterrupted service, permanent availability of every book, or absolute accuracy of third-party information.
              </p>
              <p>
                These terms do not waive users’ statutory rights or our applicable legal obligations.
              </p>
            </>
          ) : (
            <>
              <p>
                আমরা ওয়েবসাইট নির্ভুল, নিরাপদ এবং সচল রাখার চেষ্টা করি। তবে নিরবচ্ছিন্ন পরিষেবা, প্রতিটি বইয়ের স্থায়ী প্রাপ্যতা অথবা তৃতীয় পক্ষের তথ্যের সম্পূর্ণ নির্ভুলতার নিশ্চয়তা দেওয়া সম্ভব নয়।
              </p>
              <p>
                এই শর্তাবলী ব্যবহারকারীর আইনগত অধিকার বা আমাদের প্রযোজ্য আইনি দায়বদ্ধতা বাতিল করে না।
              </p>
            </>
          )}
        </div>
      </section>
    </InfoPageLayout>
  );
}
