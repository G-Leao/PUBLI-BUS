-- Janela de horário da campanha na playlist do tablet.
-- Sem janela, a campanha toca o dia todo. displayWeekdays guarda os dias
-- em que a janela abre (0 domingo até 6 sábado, vazio é todo dia).
ALTER TABLE "Campaign" ADD COLUMN "displayStartTime" TEXT;
ALTER TABLE "Campaign" ADD COLUMN "displayEndTime" TEXT;
ALTER TABLE "Campaign" ADD COLUMN "displayWeekdays" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[];
