// Test HTML to JSON conversion
import { JSDOM } from 'jsdom';

// Mock DOM environment
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.DOMParser = dom.window.DOMParser;
global.Node = dom.window.Node;

// Import the conversion function
import fs from 'fs';
const conversionCode = fs.readFileSync('./app/dashboard/visual-builder/[id]/utils/htmlToComponentJson.ts', 'utf8');

// Extract and evaluate the functions
eval(conversionCode.replace('export function', 'function').replace(/import.*\n/g, ''));

// Test HTML
const testHtml = `<div class="h-[100vh] bg-[#0e0e0e] flex items-center justify-center">
        <div class="fixed w-[100%] top-[24px]">
          <div
            class="bg-white mx-auto pt-[14px] pr-[14px] pb-[14px] pl-[14px] rounded-[8px] w-[100%] flex justify-between items-center max-w-[1400px]"
          >
            <a href="https://editozclub.com/" id="ii7q"
              ><img
                src="https://storage.googleapis.com/msgsndr/ObI3RhVYgPvDw5YpwlQa/media/6990ae3f24813cb8a97dda92.png"
                alt="logo"
                id="i5ca"
                class="w-[100%] max-w-[160px]"
            /></a>
            <div id="ilvn" class="flex justify-center gap-[36px]">
              <p
                id="iwie"
                class="font-[600] text-black hover:text-yellow-600 duration-300"
              >
                About
              </p>
            </div>
          </div>
        </div>
      </div>`;

try {
  const result = htmlToComponentJson(testHtml);
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error('Error:', error.message);
}
