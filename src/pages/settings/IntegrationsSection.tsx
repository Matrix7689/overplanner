import { Section, Status } from "./parts";

export function IntegrationsSection() {
  return (
    <Section title="Integrations">
      <Status label="Phone capture and share menu" value="Install from /capture/ on your phone" />
      <Status label="Google Keep import" value="Not set up" />
      <Status label="WhatsApp import" value="Not set up" />
    </Section>
  );
}
