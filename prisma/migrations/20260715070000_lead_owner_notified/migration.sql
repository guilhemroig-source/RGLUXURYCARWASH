-- Notification au commerce lors d'un abandon à l'étape coordonnées
ALTER TABLE "Lead" ADD COLUMN "ownerNotifiedAt" TIMESTAMP(3);
