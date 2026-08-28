@echo off
cd /d E:\BETIQ
git rm -q --cached deploy-prep.cmd git-out.txt > cleanup-out.txt 2>&1
del /q deploy-prep.cmd git-out.txt git-exit.txt show-out.txt ls-out.txt show-done.txt 2>nul
git add -A >> cleanup-out.txt 2>&1
git commit -m "Chore: remove scratch files from repo; ignore local validation artifacts" >> cleanup-out.txt 2>&1
git push >> cleanup-out.txt 2>&1
echo %ERRORLEVEL% > cleanup-exit.txt
