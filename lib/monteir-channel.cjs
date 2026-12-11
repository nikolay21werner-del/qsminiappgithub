"use strict";
const title = "MONTEIR AI | Фото и промпты";
const studio = "https://t.me/MONTEIR_AI_BOT?startapp";
const description = "Идеи для нейрофото и промпты, которые можно скопировать. Показываем результат и объясняем, как повторить кадр.\n\nСтудия и галерея: " + studio;
function targetFor(value) {
 const s=typeof value==="string"?value.trim():"";
 return /^@[A-Za-z][A-Za-z0-9_]{4,31}$/.test(s)?s.toLowerCase():"";
}
async function configureChannel({target,member,identity,call,readAvatar}) {
 if (!target || !Number.isSafeInteger(member) || !Number.isSafeInteger(identity)) return "Настройка канала пока не подключена.";
 const channel=await call("getChat",{chat_id:target});
 if(channel?.type!=="channel" || "@"+String(channel.username||"").toLowerCase()!==target || !Number.isSafeInteger(channel.id)) return "Не нашёл настроенный канал.";
 const chat_id=channel.id;
 const owner=await call("getChatMember",{chat_id,user_id:member});
 if(owner?.status!=="creator") return "Оформление может применить только владелец канала.";
 const bot=await call("getChatMember",{chat_id,user_id:identity});
 if(bot?.status!=="administrator"||!bot.can_change_info) return "Дай боту право «Изменение профиля канала», затем повтори /channelsetup.";
 const photo=new FormData();
 photo.append("chat_id",String(chat_id));
 photo.append("photo",new Blob([await readAvatar()],{type:"image/jpeg"}),"monteir-channel.jpg");
 if(channel.title!==title) await call("setChatTitle",{chat_id,title});
 if(channel.description!==description) await call("setChatDescription",{chat_id,description});
 await call("setChatPhoto",photo);
 const verify=await call("getChat",{chat_id});
 if(verify?.title!==title || verify.description!==description || !verify.photo?.small_file_id) return "Настройки отправлены, но не всё удалось подтвердить.";
 return "Название, описание, ссылка на студию и аватарка канала обновлены.";
}
module.exports={configureChannel,targetFor,title,description};
