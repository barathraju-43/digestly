import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
  Tailwind,
} from "@react-email/components";
import * as React from "react";

interface DigestEmailProps {
  date: string;
  items: {
    title: string;
    url: string;
    summary: string;
    keyPoints?: string[];
  }[];
  dashboardUrl: string;
}

export const DigestEmail = ({
  date,
  items = [],
  dashboardUrl,
}: DigestEmailProps) => {
  const previewText = `Your Daily Digest for ${date}`;

  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Tailwind>
        <Body className="bg-white my-auto mx-auto font-sans">
          <Container className="border border-solid border-[#eaeaea] rounded my-[40px] mx-auto p-[20px] w-[465px]">
            <Heading className="text-black text-[24px] font-normal text-center p-0 my-[30px] mx-0">
              Daily Digest AI
            </Heading>
            <Text className="text-black text-[14px] leading-[24px]">
              Here is your personalized digest for <strong>{date}</strong>.
            </Text>
            
            {items.map((item, index) => (
              <Section key={index} className="mb-[32px]">
                <Hr className="border border-solid border-[#eaeaea] my-[26px] mx-0 w-full" />
                <Heading as="h3" className="text-black text-[20px] font-medium m-0 mb-[12px]">
                  <Link href={item.url} className="text-blue-600 no-underline">
                    {item.title || "Untitled Content"}
                  </Link>
                </Heading>
                <Text className="text-[#525f7f] text-[16px] leading-[24px] mb-[16px]">
                  {item.summary}
                </Text>
                {item.keyPoints && item.keyPoints.length > 0 && (
                  <div className="bg-gray-50 p-4 rounded-md">
                    <Text className="text-black text-[14px] font-bold m-0 mb-[8px]">
                      Key Takeaways:
                    </Text>
                    <ul className="m-0 pl-[20px]">
                      {item.keyPoints.map((point, i) => (
                        <li key={i} className="text-[#525f7f] text-[14px] leading-[22px] mb-[4px]">
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Section>
            ))}

            <Hr className="border border-solid border-[#eaeaea] my-[26px] mx-0 w-full" />
            <Text className="text-[#666666] text-[12px] leading-[24px] text-center">
              <Link href={dashboardUrl} className="text-blue-600 no-underline">
                View Dashboard
              </Link>
              {" • "}
              <Link href={`${dashboardUrl}/settings`} className="text-blue-600 no-underline">
                Unsubscribe
              </Link>
            </Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default DigestEmail;
