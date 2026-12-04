PREVIEW IMAGES (shown when a lesson link is shared on Facebook, WhatsApp, ...)
Size 1200x630, png / jpg / webp. Put the file in this folder tree. The most specific image found is used:

  arabic/assets/1SY/literature/module1/section1/lesson3.png   lesson
  arabic/assets/1SY/literature/module1/section1.png           sub-module (section)
  arabic/assets/1SY/literature/module1.png                    module
  arabic/assets/1SY/literature.png                            category
  arabic/assets/1SY.png                                       year
  arabic/assets/arabic.png                                    whole app
  (nothing found -> icons/icon-512x512.png)

Year 2-4 secondary sections add the section code:  arabic/assets/3SY/secLit/language/module3/lesson1.png
Codes: years 1SY 2SY 3SY 4SY 5BY..9BY GEN | sections secEco secMath secSci secLit
       categories literature communication language rhetoric writing transliteration reading
The choice is made when the site is deployed (tools/build.mjs, step og). Test locally (needs Node):  node tools/build.mjs og --dry
After a new image is deployed, ask Facebook to refresh its cache: https://developers.facebook.com/tools/debug/
